import type { Metadata } from "next";
import { MusicSite } from "./MusicSite";

export const metadata: Metadata = {
  title: "暮声电台 | Afterglow Sessions",
  description: "一个以全屏海报、深色舞台光和沉浸式播放体验组成的音乐网站。",
};

export default function Home() {
  return <MusicSite />;
}
