"use client";
// Audio and video players for lessons, with the browser's download button and
// right-click "save" turned off. This stops casual saving; it can't stop
// screen recording, and paid files are also protected on the server.
import type { AudioHTMLAttributes, VideoHTMLAttributes } from "react";

const noMenu = (e: { preventDefault(): void }) => e.preventDefault();

export function LessonVideo(props: VideoHTMLAttributes<HTMLVideoElement>) {
  return <video {...props} controls controlsList="nodownload" onContextMenu={noMenu} />;
}

export function LessonAudio(props: AudioHTMLAttributes<HTMLAudioElement>) {
  return <audio {...props} controls controlsList="nodownload" onContextMenu={noMenu} />;
}
