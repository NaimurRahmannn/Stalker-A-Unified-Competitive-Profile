from rest_framework.routers import SimpleRouter

from apps.contests.views import ContestEntryViewSet

router = SimpleRouter()
router.register("", ContestEntryViewSet, basename="contest-entry")

urlpatterns = router.urls
