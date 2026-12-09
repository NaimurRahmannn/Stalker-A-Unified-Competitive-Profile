from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("connectors", "0010_ctfyearlyranking_organizer_points"),
    ]

    operations = [
        migrations.AddField(
            model_name="codeforcesstats",
            name="accepted_daily_activity",
            field=models.JSONField(blank=True, null=True),
        ),
    ]
