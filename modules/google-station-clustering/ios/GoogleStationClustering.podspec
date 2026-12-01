Pod::Spec.new do |s|
  s.name           = 'GoogleStationClustering'
  s.version        = '1.0.0'
  s.summary        = 'Google Maps clustering for sample stations'
  s.homepage       = 'https://github.com/googlemaps/google-maps-ios-utils'
  s.license        = { :type => 'MIT' }
  s.author         = 'Maps Carburant FR'
  s.platforms      = { :ios => '16.0' }
  s.source         = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'

  if $google_station_clustering_enabled
    s.dependency 'GoogleMaps'
    s.dependency 'Google-Maps-iOS-Utils'
    s.pod_target_xcconfig = { 'SWIFT_ACTIVE_COMPILATION_CONDITIONS' => '$(inherited) GOOGLE_STATION_CLUSTERING' }
  end
end
