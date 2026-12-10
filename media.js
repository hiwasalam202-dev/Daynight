
(() => {
  "use strict";

  const style = document.createElement("style");
  style.textContent = `
    .moment-gallery {
      position:relative;
      margin-top:12px;
      background:#102c23;
      border-radius:15px;
      overflow:hidden
    }
    .moment-gallery img {
      display:block;
      width:100%;
      max-height:560px;
      object-fit:contain;
      cursor:zoom-in
    }
    .moment-gallery-tools {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:10px;
      padding:9px;
      background:#183d30;
      color:#f3f4e9
    }
    .moment-gallery-tools button,
    .moment-video-tools button {
      background:#315d49;
      color:#fff;
      border-radius:10px;
      padding:8px 12px
    }
    .moment-video {
      display:block;
      width:100%;
      max-height:560px;
      background:#07170f;
      border-radius:15px;
      margin-top:12px
    }
    .moment-video-tools {
      display:flex;
      align-items:center;
      gap:9px;
      flex-wrap:wrap;
      margin-top:7px
    }
    .moment-video-tools input[type=range] {
      min-width:70px;
      flex:1;
      accent-color:#d7b879
    }
    .moment-video-time {
      font-size:12px;
      color:#b4c7b8;
      white-space:nowrap
    }
    .moment-lightbox {
      position:fixed;
      inset:0;
      background:#050b08f5;
      z-index:1000;
      display:none;
      align-items:center;
      justify-content:center;
      padding:12px
    }
    .moment-lightbox.open {display:flex}
    .moment-lightbox img {
      max-width:100%;
      max-height:90vh;
      object-fit:contain
    }
    .moment-lightbox button {
      position:absolute;
      background:#183d30;
      color:white;
      border:0;
      border-radius:50%;
      width:42px;
      height:42px;
      font-size:22px
    }
    .moment-lightbox .close {top:18px;right:18px}
  `;
  document.head.appendChild(style);

  const lightbox = document.createElement("div");
  lightbox.className = "moment-lightbox";
  lightbox.id = "momentLightbox";
  lightbox.innerHTML = `
    <button class="close" onclick="momentClosePhoto()">×</button>
    <button style="left:14px" onclick="momentLightboxMove(-1)">‹</button>
    <img id="momentLightboxImage" alt="Photo">
    <button style="right:14px" onclick="momentLightboxMove(1)">›</button>
  `;
  document.body.appendChild(lightbox);

  let lightboxPhotos = [];
  let lightboxIndex = 0;

  function mediaPaths(post) {
    if (!post.media_url) return [];

    const raw = String(post.media_url);

    if (post.media_type === "video") return [raw];

    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(x => typeof x === "string" && x);
      }
    } catch (_) {}

    return [raw];
  }

  window.momentOpenPhoto = function(encoded, index) {
    try {
      lightboxPhotos = JSON.parse(decodeURIComponent(encoded));
    } catch (_) {
      lightboxPhotos = [];
    }

    if (!lightboxPhotos.length) return;

    lightboxIndex = Math.max(
      0,
      Math.min(index, lightboxPhotos.length - 1)
    );

    window.momentShowLightboxPhoto();
    lightbox.classList.add("open");
  };

  window.momentShowLightboxPhoto = function() {
    document.getElementById("momentLightboxImage").src =
      publicUrlSync(lightboxPhotos[lightboxIndex]);
  };

  window.momentLightboxMove = function(delta) {
    if (!lightboxPhotos.length) return;

    lightboxIndex =
      (lightboxIndex + delta + lightboxPhotos.length) %
      lightboxPhotos.length;

    window.momentShowLightboxPhoto();
  };

  window.momentClosePhoto = function() {
    lightbox.classList.remove("open");
    document.getElementById("momentLightboxImage").src = "";
  };

  window.momentGalleryMove = function(id, delta) {
    const image = document.getElementById(
      "moment-gallery-image-" + id
    );

    if (!image) return;

    let paths;

    try {
      paths = JSON.parse(decodeURIComponent(image.dataset.photos));
    } catch (_) {
      return;
    }

    if (!paths.length) return;

    const next =
      (Number(image.dataset.index || 0) + delta + paths.length) %
      paths.length;

    image.dataset.index = String(next);
    image.src = publicUrlSync(paths[next]);

    const counter = document.getElementById(
      "moment-gallery-count-" + id
    );

    if (counter) {
      counter.textContent = (next + 1) + " / " + paths.length;
    }

    image.onclick = () =>
      window.momentOpenPhoto(image.dataset.photos, next);
  };

  window.momentSeekVideo = function(id, slider) {
    const video = document.getElementById("moment-video-" + id);

    if (video && Number.isFinite(video.duration)) {
      video.currentTime = Number(slider.value);
    }
  };

  window.momentSetVolume = function(id, slider) {
    const video = document.getElementById("moment-video-" + id);

    if (video) video.volume = Number(slider.value);
  };

  window.momentUpdateVideoTime = function(id) {
    const video = document.getElementById("moment-video-" + id);
    const seek = document.getElementById("moment-seek-" + id);
    const label = document.getElementById("moment-time-" + id);

    if (!video || !seek || !label) return;

    if (Number.isFinite(video.duration)) {
      seek.max = String(video.duration);
      seek.value = String(video.currentTime);
    }

    const fmt = n => {
      n = Math.floor(n || 0);
      return Math.floor(n / 60) + ":" +
        String(n % 60).padStart(2, "0");
    };

    label.textContent =
      fmt(video.currentTime) + " / " + fmt(video.duration);
  };

  window.momentFullscreen = function(id) {
    const video = document.getElementById("moment-video-" + id);

    if (!video) return;

    if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    } else if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  };

  window.postCard = function(p) {
    const owner = profiles[p.user_id] || {};
    const name =
      owner.display_name || owner.username || "Member";

    const when = new Date(p.created_at).toLocaleString();
    const paths = mediaPaths(p);

    let media = "";

    if (paths.length && p.media_type === "video") {
      const url = esc(publicUrlSync(paths[0]));

      media =
        '<video id="moment-video-' + p.id +
        '" class="moment-video" controls playsinline preload="metadata" src="' +
        url +
        '" ontimeupdate="momentUpdateVideoTime(\'' + p.id +
        '\')" onloadedmetadata="momentUpdateVideoTime(\'' +
        p.id + '\')"></video>' +

        '<div class="moment-video-tools">' +
        '<span id="moment-time-' + p.id +
        '" class="moment-video-time">0:00 / 0:00</span>' +

        '<input id="moment-seek-' + p.id +
        '" aria-label="Seek video" type="range" min="0" max="100" value="0" oninput="momentSeekVideo(\'' +
        p.id + '\',this)">' +

        '<label class="moment-video-time">Volume</label>' +

        '<input aria-label="Video volume" type="range" min="0" max="1" step="0.05" value="1" oninput="momentSetVolume(\'' +
        p.id + '\',this)">' +

        '<button onclick="momentFullscreen(\'' +
        p.id + '\')">Full screen</button>' +
        '</div>';

    } else if (paths.length) {
      const safePaths =
        encodeURIComponent(JSON.stringify(paths));

      const first = esc(publicUrlSync(paths[0]));

      media =
        '<div class="moment-gallery">' +

        '<img id="moment-gallery-image-' + p.id +
        '" data-photos="' + safePaths +
        '" data-index="0" src="' + first +
        '" alt="Post photo" loading="lazy" onclick="momentOpenPhoto(\'' +
        safePaths + '\',0)">' +

        (paths.length > 1
          ? '<div class="moment-gallery-tools">' +
            '<button onclick="momentGalleryMove(\'' +
            p.id + '\',-1)">Previous</button>' +
            '<span id="moment-gallery-count-' + p.id +
            '">1 / ' + paths.length + '</span>' +
            '<button onclick="momentGalleryMove(\'' +
            p.id + '\',1)">Next</button>' +
            '</div>'
          : '') +

        '</div>';
    }

    return '<article class="card" id="post-' + p.id + '">' +

      '<div class="row">' +
      avatar(owner) +

      '<div class="grow">' +
      '<b>' + esc(name) + '</b>' +
      '<div class="muted">@' +
      esc(owner.username || '') + ' · ' +
      esc(when) + '</div>' +
      '</div>' +

      (p.user_id === user.id
        ? '<button class="small-link" onclick="deletePost(\'' +
          p.id + '\')">Delete</button>'
        : '') +

      '</div>' +

      (p.caption ? '<p>' + esc(p.caption) + '</p>' : '') +

      media +

      '<div class="post-actions">' +
      '<button id="like-' + p.id +
      '" onclick="toggleLike(\'' + p.id +
      '\')">♡ Like</button>' +

      '<button onclick="showLikes(\'' + p.id +
      '\')">♡ <span id="count-' + p.id +
      '">0</span> likes</button>' +

      '<button onclick="toggleComments(\'' +
      p.id + '\')">Comment</button>' +

      '<button onclick="repost(\'' +
      p.id + '\')">↗ Repost</button>' +

      '<button onclick="sharePost(\'' +
      p.id + '\')">Share</button>' +

      '</div>' +

      '<div id="comments-' + p.id +
      '" class="hidden">' +

      '<div id="comment-list-' + p.id + '"></div>' +

      '<div class="row">' +

      '<input id="comment-input-' + p.id +
      '" class="field" placeholder="Write a comment...">' +

      '<button class="btn" onclick="addComment(\'' +
      p.id + '\')">Send</button>' +

      '</div></div></article>';
  };

  window.createPost = async function() {
    const button = $("postButton");
    const caption = $("postCaption").value.trim();
    const files = Array.from($("postFile").files || []);

    if (!caption && !files.length) {
      $("postStatus").textContent =
        "Write something or choose a photo/video first.";
      return;
    }

    if (
      files.length > 1 &&
      files.some(file => !file.type.startsWith("image/"))
    ) {
      $("postStatus").textContent =
        "For a carousel, choose photos only. Videos must be posted one at a time.";
      return;
    }

    if (
      files.some(file =>
        !file.type.startsWith("image/") &&
        !file.type.startsWith("video/")
      )
    ) {
      $("postStatus").textContent =
        "Please choose image or video files.";
      return;
    }

    button.disabled = true;
    button.textContent = "Posting...";
    $("postStatus").textContent = "Uploading your moment...";

    try {
      let mediaUrl = null;
      let mediaType = null;

      if (files.length) {
        const uploaded = await Promise.all(
          files.map(file => uploadFile(file, "posts"))
        );

        mediaType = files[0].type.startsWith("video/")
          ? "video"
          : "image";

        mediaUrl = mediaType === "video"
          ? uploaded[0]
          : JSON.stringify(uploaded);
      }

      const { error } = await db
        .from("moments_posts")
        .insert({
          user_id: user.id,
          caption,
          media_url: mediaUrl,
          media_type: mediaType,
          visibility: $("postVisibility").value
        });

      if (error) {
        throw new Error("Post could not be saved: " + error.message);
      }

      $("postCaption").value = "";
      $("postFile").value = "";
      $("postStatus").textContent = "Your moment was posted!";

      await loadPosts();

    } catch (e) {
      $("postStatus").textContent =
        e.message || "Something went wrong while posting.";

    } finally {
      button.disabled = false;
      button.textContent = "Post moment";
    }
  };

  const fileInput = document.getElementById("postFile");

  if (fileInput) {
    fileInput.multiple = true;
    fileInput.accept = "image/*,video/*";

    const hint = document.createElement("div");
    hint.className = "muted";
    hint.textContent =
      "You can select multiple photos for one post. Videos are posted one at a time.";

    fileInput.insertAdjacentElement("afterend", hint);
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      window.momentClosePhoto();
    }

    if (
      event.key === "ArrowLeft" &&
      lightbox.classList.contains("open")
    ) {
      window.momentLightboxMove(-1);
    }

    if (
      event.key === "ArrowRight" &&
      lightbox.classList.contains("open")
    ) {
      window.momentLightboxMove(1);
    }
  });

})();
