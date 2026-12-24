from django.db.models import Case, Exists, IntegerField, OuterRef, Q, Value, When
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from apps.accounts.models import User
from apps.profiles.follows import ConnectionPagination, ConnectionSerializer
from apps.profiles.models import Follow

MIN_QUERY_LENGTH = 2
MAX_QUERY_LENGTH = 100


class PersonSerializer(ConnectionSerializer):
    class Meta(ConnectionSerializer.Meta):
        fields = (*ConnectionSerializer.Meta.fields, "institution")
        read_only_fields = fields


class PeopleSearchView(ListAPIView):
    """Finds other people by the username, name or institution on their public profile."""

    permission_classes = [IsAuthenticated]
    serializer_class = PersonSerializer
    pagination_class = ConnectionPagination

    def get_queryset(self):
        # Postgres rejects NUL characters.
        query = self.request.query_params.get("q", "").replace("\x00", "").strip()[:MAX_QUERY_LENGTH].removeprefix("@").strip()
        if len(query) < MIN_QUERY_LENGTH:
            return User.objects.none()

        people = User.objects.filter(is_active=True, profile_public=True).exclude(pk=self.request.user.pk)
        for word in query.split():
            people = people.filter(
                Q(username__icontains=word) | Q(full_name__icontains=word) | Q(institution__icontains=word),
            )
        return people.annotate(
            is_following=Exists(Follow.objects.filter(follower=self.request.user, following=OuterRef("pk"))),
            closeness=Case(
                When(username__iexact=query, then=Value(0)),
                When(Q(username__istartswith=query) | Q(full_name__istartswith=query), then=Value(1)),
                When(Q(username__icontains=query) | Q(full_name__icontains=query), then=Value(2)),
                default=Value(3),
                output_field=IntegerField(),
            ),
        ).order_by("closeness", "username")
