import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("connectors", "0011_codeforcesstats_accepted_daily_activity"),
    ]

    operations = [
        migrations.CreateModel(
            name="LeetCodeAcceptedSubmission",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("problem_slug", models.CharField(max_length=255)),
                ("submitted_at", models.DateTimeField()),
                (
                    "stats",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="accepted_submissions",
                        to="connectors.leetcodestats",
                    ),
                ),
            ],
            options={
                "constraints": [
                    models.UniqueConstraint(
                        fields=("stats", "submitted_at", "problem_slug"),
                        name="unique_leetcode_accepted_submission",
                    )
                ],
            },
        )
    ]
