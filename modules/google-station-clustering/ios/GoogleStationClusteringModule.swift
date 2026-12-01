import ExpoModulesCore

#if GOOGLE_STATION_CLUSTERING
import CoreLocation
import GoogleMaps
import GoogleMapsUtils
import UIKit
#endif

public final class GoogleStationClusteringModule: Module {
  #if GOOGLE_STATION_CLUSTERING
  private var sessions: [Int: Session] = [:]
  #endif

  public func definition() -> ModuleDefinition {
    Name("GoogleStationClustering")

    AsyncFunction("attach") { (tag: Int, points: [[Double]]) -> Bool in
      #if GOOGLE_STATION_CLUSTERING
      guard points.allSatisfy({ $0.count == 3 }),
            let root = self.appContext?.findView(withTag: tag, ofType: UIView.self),
            let map = self.googleMap(in: root) else { return false }
      let renderer = StationSnapshot()
      let manager = GMUClusterManager(
        map: map, algorithm: GMUNonHierarchicalDistanceBasedAlgorithm(), renderer: renderer
      )
      manager.add(points.map { Station(id: $0[0], latitude: $0[1], longitude: $0[2]) })
      self.sessions[tag] = Session(map: map, manager: manager, renderer: renderer)
      return true
      #else
      return false
      #endif
    }.runOnQueue(.main)

    AsyncFunction("clusters") { (tag: Int) -> [[Double]]? in
      #if GOOGLE_STATION_CLUSTERING
      guard let session = self.sessions[tag] else { return nil }
      session.manager.cluster()
      let bounds = GMSCoordinateBounds(region: session.map.projection.visibleRegion())
      let expansionZoom = Double(min(session.map.camera.zoom + 1, session.map.maxZoom))
      return session.renderer.clusters.compactMap { cluster in
        let position = cluster.position
        guard bounds.contains(position),
              let id = cluster.items.compactMap({ ($0 as? Station)?.id }).min() else { return nil }
        return [id, position.latitude, position.longitude, Double(cluster.count), expansionZoom]
      }
      #else
      return nil
      #endif
    }.runOnQueue(.main)

    AsyncFunction("detach") { (tag: Int) in
      #if GOOGLE_STATION_CLUSTERING
      self.sessions.removeValue(forKey: tag)
      #endif
    }.runOnQueue(.main)
  }

  #if GOOGLE_STATION_CLUSTERING
  private func googleMap(in view: UIView) -> GMSMapView? {
    if let map = view as? GMSMapView { return map }
    return view.subviews.lazy.compactMap { self.googleMap(in: $0) }.first
  }

  private struct Session {
    let map: GMSMapView
    let manager: GMUClusterManager
    let renderer: StationSnapshot
  }

  private final class Station: NSObject, GMUClusterItem {
    let id: Double
    let position: CLLocationCoordinate2D

    init(id: Double, latitude: Double, longitude: Double) {
      self.id = id
      position = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }
  }

  // Keep the React Native map's delegate and marker rendering in place.
  private final class StationSnapshot: NSObject, GMUClusterRenderer {
    var clusters: [GMUCluster] = []

    func renderClusters(_ clusters: [GMUCluster]) {
      self.clusters = clusters
    }

    func update() {}
  }
  #endif
}
