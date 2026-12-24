from django.contrib import admin

from apps.contests.models import ContestEntry


@admin.register(ContestEntry)
class ContestEntryAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "domain", "contest_type", "contest_date", "rank", "is_public")
    list_filter = ("domain", "contest_type", "mode", "is_public")
    search_fields = ("name", "team_name", "user__username")
    raw_id_fields = ("user",)
    # Certificates are private files, so the admin has no link that could open them.
    exclude = ("certificate",)
