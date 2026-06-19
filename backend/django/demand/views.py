from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import DemandItem
from .serializers import DemandItemSerializer


@api_view(["GET"])
def demand_list(_request):
    items = DemandItem.objects.all()
    return Response(DemandItemSerializer(items, many=True).data)
