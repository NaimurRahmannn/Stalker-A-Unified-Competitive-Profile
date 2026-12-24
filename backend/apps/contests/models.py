from django.conf import settings
from django.db import models, transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from apps.contests.certificates import certificate_path, certificate_storage


class ContestEntry(models.Model):
    """A self-reported contest result that no linked platform can provide.

    An entry can only be public while it has proof: a certificate or a link.
    """

    class Domain(models.TextChoices):
        COMPETITIVE_PROGRAMMING = "competitive_programming", "Competitive programming"
        CTF = "ctf", "CTF"
        DATATHON = "datathon", "Datathon"

    class ContestType(models.TextChoices):
        ICPC_WORLD_FINALS = "icpc_world_finals", "ICPC World Finals"
        ICPC_REGIONAL = "icpc_regional", "ICPC Regional"
        IUPC = "iupc", "IUPC"
        META_HACKER_CUP = "meta_hacker_cup", "Meta Hacker Cup"
        FINAL = "final", "CTF final"
        NATIONAL = "national", "National contest"
        UNIVERSITY = "university", "University contest"
        COMPANY = "company", "Company contest"
        CONFERENCE = "conference", "Conference contest"
        OTHER = "other", "Other"

    class Mode(models.TextChoices):
        ONSITE = "onsite", "Onsite"
        ONLINE = "online", "Online"

    class Participation(models.TextChoices):
        SOLO = "solo", "Solo"
        TEAM = "team", "Team"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="contest_entries")
    domain = models.CharField(max_length=32, choices=Domain.choices)
    name = models.CharField(max_length=255)
    contest_type = models.CharField(max_length=32, choices=ContestType.choices)
    mode = models.CharField(max_length=10, choices=Mode.choices)
    contest_date = models.DateField()
    # Null means the contest gave no official rank, such as an honorable mention.
    rank = models.PositiveIntegerField(null=True, blank=True)
    total_participants = models.PositiveIntegerField(null=True, blank=True)
    participation = models.CharField(max_length=10, choices=Participation.choices)
    team_name = models.CharField(max_length=255, blank=True)
    award = models.CharField(max_length=255, blank=True)
    organizer = models.CharField(max_length=255, blank=True)
    location = models.CharField(max_length=255, blank=True)
    description = models.TextField(max_length=5000, blank=True)
    proof_url = models.URLField(max_length=500, blank=True)
    certificate = models.FileField(storage=certificate_storage, upload_to=certificate_path, blank=True)
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-contest_date", "-pk"]
        verbose_name_plural = "contest entries"
        indexes = [models.Index(fields=["user", "domain", "-contest_date"], name="contest_user_domain_idx")]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(is_public=False) | ~models.Q(proof_url="") | ~models.Q(certificate=""),
                name="contest_public_needs_proof_chk",
            ),
            models.CheckConstraint(
                condition=models.Q(rank__isnull=True) | models.Q(rank__gte=1), name="contest_rank_gte_1_chk",
            ),
            models.CheckConstraint(
                condition=models.Q(rank__isnull=True) | models.Q(total_participants__isnull=True)
                | models.Q(rank__lte=models.F("total_participants")),
                name="contest_rank_lte_total_chk",
            ),
        ]

    @property
    def has_proof(self) -> bool:
        return bool(self.proof_url or self.certificate)

    def __str__(self) -> str:
        return f"{self.name} ({self.contest_date})"


CONTEST_TYPES = {
    ContestEntry.Domain.COMPETITIVE_PROGRAMMING: {
        "icpc_world_finals", "icpc_regional", "iupc", "meta_hacker_cup", "national", "university", "company", "other",
    },
    ContestEntry.Domain.CTF: {"final", "national", "university", "company", "conference", "other"},
    ContestEntry.Domain.DATATHON: {"national", "university", "company", "conference", "other"},
}


def delete_certificate_after_commit(name: str) -> None:
    if name:
        transaction.on_commit(lambda: certificate_storage().delete(name))


@receiver(post_delete, sender=ContestEntry)
def delete_certificate_with_entry(sender, instance, **kwargs):
    # A signal also covers entries removed along with their account.
    delete_certificate_after_commit(instance.certificate.name)
