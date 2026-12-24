
from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from apps.profiles.search import PeopleSearchView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/accounts/", include("apps.accounts.urls")),
    path("api/v1/dashboard/", include("apps.dashboard.urls")),
    path("api/v1/profile/", include("apps.profiles.urls")),
    path("api/v1/people/", PeopleSearchView.as_view(), name="people-search"),
    path("api/v1/", include("apps.connectors.urls")),
    path("api/v1/hackathons/", include("apps.hackathons.urls")),
    path("api/v1/datathons/", include("apps.datathons.urls")),
    path("api/v1/contests/", include("apps.contests.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
