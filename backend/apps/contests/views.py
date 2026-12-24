from django.http import FileResponse, Http404
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated

from apps.contests.certificates import certificate_content_type
from apps.contests.models import ContestEntry
from apps.contests.serializers import ContestEntrySerializer

MAX_ENTRIES_PER_USER = 200


def certificate_response(entry: ContestEntry) -> FileResponse:
    if not entry.certificate:
        raise Http404
    try:
        content = entry.certificate.open("rb")
    except FileNotFoundError as exc:
        raise Http404 from exc
    response = FileResponse(content, content_type=certificate_content_type(entry.certificate.name))
    response["Content-Disposition"] = "inline"
    response["X-Content-Type-Options"] = "nosniff"
    response["Cache-Control"] = "private, no-store"
    return response


class ContestEntryViewSet(viewsets.ModelViewSet):
    """The signed-in user's own contest entries, optionally for one area."""

    permission_classes = [IsAuthenticated]
    serializer_class = ContestEntrySerializer

    def get_queryset(self):
        entries = ContestEntry.objects.filter(user=self.request.user)
        domain = self.request.query_params.get("domain")
        if domain is None:
            return entries
        if domain not in ContestEntry.Domain.values:
            raise serializers.ValidationError({"domain": "Choose a valid area."})
        return entries.filter(domain=domain)

    def perform_create(self, serializer):
        if ContestEntry.objects.filter(user=self.request.user).count() >= MAX_ENTRIES_PER_USER:
            raise serializers.ValidationError({"detail": f"You can add up to {MAX_ENTRIES_PER_USER} contests."})
        serializer.save(user=self.request.user)

    @action(detail=True, methods=["get"])
    def certificate(self, request, pk=None):
        return certificate_response(self.get_object())
