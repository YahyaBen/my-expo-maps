const { withPodfile } = require('expo/config-plugins');

module.exports = function withGoogleStationClustering(config, { enabled }) {
  return withPodfile(config, (config) => {
    const contents = config.modResults.contents.replace(
      /^\$google_station_clustering_enabled = .*\r?\n/m,
      '',
    );
    config.modResults.contents = `$google_station_clustering_enabled = ${enabled}\n${contents}`;
    return config;
  });
};
