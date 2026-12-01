package expo.modules.googlestationclustering

import com.facebook.react.bridge.ReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.google.android.gms.maps.GoogleMap
import com.google.android.gms.maps.model.LatLng
import com.google.maps.android.clustering.ClusterItem
import com.google.maps.android.clustering.ClusterManager
import com.google.maps.android.collections.MarkerManager
import com.rnmaps.maps.MapView
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoogleStationClusteringModule : Module() {
  private val sessions = mutableMapOf<Int, Session>()

  override fun definition() = ModuleDefinition {
    Name("GoogleStationClustering")

    AsyncFunction("attach") { tag: Int, points: List<List<Double>> ->
      if (points.any { it.size != 3 }) return@AsyncFunction false
      val context = appContext.reactContext as? ReactContext ?: return@AsyncFunction false
      val manager = UIManagerHelper.getUIManagerForReactTag(context, tag)
      val map = (manager?.resolveView(tag) as? MapView)?.map ?: return@AsyncFunction false
      // A collection manager without a map leaves react-native-maps' marker listeners in place.
      val clusterManager = ClusterManager<Station>(context, map, MarkerManager(null))
      clusterManager.addItems(points.map { (id, latitude, longitude) ->
        Station(id, LatLng(latitude, longitude))
      })
      sessions[tag] = Session(map, clusterManager)
      true
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("clusters") { tag: Int ->
      val (map, manager) = sessions[tag] ?: return@AsyncFunction null
      val zoom = map.cameraPosition.zoom
      val bounds = map.projection.visibleRegion.latLngBounds
      val expansionZoom = minOf(zoom + 1, map.maxZoomLevel).toDouble()
      manager.algorithm.getClusters(zoom).mapNotNull { cluster ->
        val position = cluster.position
        if (!bounds.contains(position)) return@mapNotNull null
        val id = cluster.items.minOf { it.id }
        listOf(id, position.latitude, position.longitude, cluster.size.toDouble(), expansionZoom)
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("detach") { tag: Int ->
      sessions.remove(tag)
      Unit
    }.runOnQueue(Queues.MAIN)
  }

  private data class Session(val map: GoogleMap, val manager: ClusterManager<Station>)

  private class Station(val id: Double, private val coordinate: LatLng) : ClusterItem {
    override fun getPosition() = coordinate
    override fun getTitle(): String? = null
    override fun getSnippet(): String? = null
    override fun getZIndex(): Float? = null
  }
}
