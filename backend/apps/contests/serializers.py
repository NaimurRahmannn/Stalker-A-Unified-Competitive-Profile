from datetime import timedelta
from urllib.parse import urlsplit

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.contests.certificates import clean_certificate
from apps.contests.models import CONTEST_TYPES, ContestEntry, delete_certificate_after_commit

NEEDS_PROOF = "Add a certificate or a proof link before publishing."


def web_url(value: str) -> bool:
    try:
        url = urlsplit(value)
        return url.scheme.lower() in {"http", "https"} and bool(url.hostname) and not url.username and not url.password
    except ValueError:
        return False


class PublicContestEntrySerializer(serializers.ModelSerializer):
    """The fields that anyone who can open the profile may see."""

    certificate_kind = serializers.SerializerMethodField()

    class Meta:
        model = ContestEntry
        fields = (
            "id", "domain", "name", "contest_type", "mode", "contest_date", "rank", "total_participants",
            "participation", "team_name", "award", "organizer", "location", "description", "proof_url",
            "certificate_kind",
        )

    def get_certificate_kind(self, entry) -> str | None:
        if not entry.certificate:
            return None
        return "pdf" if entry.certificate.name.endswith(".pdf") else "image"


class ContestEntrySerializer(PublicContestEntrySerializer):
    # Required but nullable: leaving a rank out has to be a deliberate choice.
    rank = serializers.IntegerField(min_value=1, max_value=2_147_483_647, allow_null=True)
    total_participants = serializers.IntegerField(
        min_value=1, max_value=2_147_483_647, allow_null=True, required=False,
    )
    certificate = serializers.FileField(write_only=True, required=False)
    remove_certificate = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta(PublicContestEntrySerializer.Meta):
        fields = PublicContestEntrySerializer.Meta.fields + (
            "certificate", "remove_certificate", "is_public", "created_at", "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")

    def validate_certificate(self, upload):
        return clean_certificate(upload)

    def validate_contest_date(self, value):
        # One day of slack for users whose local date is ahead of UTC.
        if value > timezone.now().date() + timedelta(days=1):
            raise serializers.ValidationError("Contest date cannot be in the future.")
        return value

    def validate_proof_url(self, value):
        if value and not web_url(value):
            raise serializers.ValidationError("Enter an http(s) link.")
        return value

    def validate(self, attrs):
        def current(name, default=None):
            return attrs.get(name, getattr(self.instance, name, default))

        if self.instance and attrs.get("domain", self.instance.domain) != self.instance.domain:
            raise serializers.ValidationError({"domain": "An entry cannot move to another area."})
        if current("contest_type") not in CONTEST_TYPES[current("domain")]:
            raise serializers.ValidationError({"contest_type": "Choose a contest type for this area."})
        rank, total = current("rank"), current("total_participants")
        if rank is not None and total is not None and rank > total:
            raise serializers.ValidationError({"rank": "Rank cannot be higher than the total."})
        if current("participation") == ContestEntry.Participation.SOLO:
            attrs["team_name"] = ""

        if attrs.pop("remove_certificate", False) and "certificate" not in attrs:
            attrs["certificate"] = ""
        if not (current("proof_url") or current("certificate")):
            if attrs.get("is_public"):
                raise serializers.ValidationError({"is_public": NEEDS_PROOF})
            # Losing the last proof takes a published entry off the profile.
            attrs["is_public"] = False
        return attrs

    def update(self, instance, validated_data):
        previous = instance.certificate.name
        with transaction.atomic():
            entry = super().update(instance, validated_data)
            if previous and previous != entry.certificate.name:
                delete_certificate_after_commit(previous)
        return entry
