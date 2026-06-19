from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("transactions", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="transaction",
            name="verification_deadline",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
