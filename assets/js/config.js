/* ---------------------------------------------------------------------------
   ORASCRIBE site configuration
   ---------------------------------------------------------------------------
   youtubeUrl
     Paste a full YouTube watch or share URL when the product demo is published.
     While the value stays "[YOUTUBE_VIDEO_URL_PLACEHOLDER]" the demo section
     plays the self-hosted launch film instead.

   launchFilm
     Path to the self-hosted launch film. It ships with the site so the demo
     works without a third-party embed.

   releaseBase
     GitHub release page for downloads and checksums.
   --------------------------------------------------------------------------- */

window.ORASCRIBE_CONFIG = {
  youtubeUrl: "[YOUTUBE_VIDEO_URL_PLACEHOLDER]",
  launchFilm: "assets/video/orascribe-launch.mp4",
  releaseBase: "https://github.com/ORASCRIBE/orascribe.github.io/releases/latest",
  repo: "https://github.com/ORASCRIBE/orascribe.github.io"
};
