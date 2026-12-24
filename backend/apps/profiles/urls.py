from django.urls import path

from apps.profiles.follows import ConnectionListView, FollowView
from apps.profiles.views import PublicContestCertificateView, PublicHackathonPortfolioView, PublicHackathonProjectDetailView, PublicProfileView


urlpatterns = [
    path("<str:username>/follow/", FollowView.as_view(), name="profile-follow"),
    path("<str:username>/followers/", ConnectionListView.as_view(direction="followers"), name="profile-followers"),
    path("<str:username>/following/", ConnectionListView.as_view(direction="following"), name="profile-following"),
    path("<str:username>/contests/<int:entry_id>/certificate/", PublicContestCertificateView.as_view(), name="public-contest-certificate"),
    path("<str:username>/hackathons/projects/<int:project_id>/", PublicHackathonProjectDetailView.as_view(), name="public-hackathon-project-detail"),
    path("<str:username>/hackathons/", PublicHackathonPortfolioView.as_view(), name="public-hackathons"),
    path("<str:username>/", PublicProfileView.as_view(), name="public-profile"),
]

