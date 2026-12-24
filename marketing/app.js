(function () {
  var RELEASES_API = "https://api.github.com/repos/andziboyrsa702-spec/drixstudio/releases/latest";
  var FALLBACK_RELEASES = "https://github.com/andziboyrsa702-spec/drixstudio/releases/latest";

  var ua = navigator.userAgent || "";
  var isMac = /Macintosh|Mac OS X/i.test(ua);
  var primaryBtn = document.getElementById("hero-primary-dl");
  var primaryLabel = document.getElementById("hero-primary-dl-label");

  if (primaryLabel) {
    primaryLabel.textContent = isMac ? "Download for macOS" : "Download for Windows";
  }

  fetch(RELEASES_API, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (res) {
      if (!res.ok) throw new Error("GitHub API unavailable");
      return res.json();
    })
    .then(function (release) {
      if (!release || !Array.isArray(release.assets)) return;

      var tag = typeof release.tag_name === "string" ? release.tag_name : "";
      var badge = document.getElementById("version-badge");
      if (badge && tag) {
        badge.textContent = "DRIX STUDIO " + tag + " · Windows & macOS";
      }

      var winAsset = release.assets.find(function (a) {
        return /\.exe$/i.test(a.name || "") && !/blockmap/i.test(a.name || "");
      });
      var macArmAsset = release.assets.find(function (a) {
        return /\.dmg$/i.test(a.name || "") && /arm64/i.test(a.name || "");
      });
      var macX64Asset = release.assets.find(function (a) {
        return /\.dmg$/i.test(a.name || "") && !/arm64/i.test(a.name || "");
      });

      function formatMb(bytes) {
        if (typeof bytes !== "number" || bytes <= 0) return "";
        return " (" + Math.round(bytes / (1024 * 1024)) + " MB)";
      }

      var winLink = document.getElementById("dl-win");
      var winNote = document.getElementById("win-note");
      if (winAsset && winAsset.browser_download_url && winLink) {
        winLink.href = winAsset.browser_download_url;
        if (winNote) {
          winNote.textContent = winAsset.name + formatMb(winAsset.size) + " · Verified GitHub Release installer.";
        }
      }

      var armLink = document.getElementById("dl-mac-arm");
      var armNote = document.getElementById("mac-arm-note");
      if (macArmAsset && macArmAsset.browser_download_url && armLink) {
        armLink.href = macArmAsset.browser_download_url;
        if (armNote) {
          armNote.textContent = macArmAsset.name + formatMb(macArmAsset.size) + " · Apple Silicon native DMG.";
        }
      }

      var x64Link = document.getElementById("dl-mac-x64");
      var x64Note = document.getElementById("mac-x64-note");
      if (macX64Asset && macX64Asset.browser_download_url && x64Link) {
        x64Link.href = macX64Asset.browser_download_url;
        if (x64Note) {
          x64Note.textContent = macX64Asset.name + formatMb(macX64Asset.size) + " · Intel Mac DMG.";
        }
      }

      if (primaryBtn) {
        var best = isMac ? (macArmAsset || macX64Asset) : winAsset;
        primaryBtn.href = (best && best.browser_download_url) ? best.browser_download_url : FALLBACK_RELEASES;
      }
    })
    .catch(function () {
      // Gracefully keep /releases/latest fallback links
    });
})();
