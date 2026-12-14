import React from "react";
import Spinning3DObject from "./3dVectors";
import JeanModelWithFixedLayout from "./JeanModelVisual";
import SynonymPage from "./SynonymPage";
import Synillion from "./Synillion";
import FakeTextMeme from "./FakeTextMeme";
import TvHome from "./TvHome";
import PlantSynth from "./PlantSynth";
import DroneSim from "./DroneSim";

export interface Tool {
  slug: string;
  title: string;
  description: string;
  component: React.ComponentType;
}

export const tools: Tool[] = [
  {
    slug: "drone",
    title: "drone sim",
    description: "fly the $40 drone i reverse-engineered, in 3d, with its real control protocol",
    component: DroneSim,
  },
  {
    slug: "tv",
    title: "living-room tv",
    description: "my fire tv's custom home screen: art anyone can send, a pixel clock and live polymarket odds",
    component: TvHome,
  },
  {
    slug: "plant-synth",
    title: "plant synth",
    description: "a raspberry pi that turns a plant's tiny electrical changes into music on a midi keyboard",
    component: PlantSynth,
  },
  {
    slug: "fake-text-meme",
    title: "fake text meme generator",
    description: "build fake group-chat screenshots in seconds",
    component: FakeTextMeme,
  },
  {
    slug: "3d-vectors",
    title: "3d vector visualizer",
    description: "interactive linear algebra in the browser with three.js",
    component: Spinning3DObject,
  },
  {
    slug: "denim-cv",
    title: "computer vision for denim",
    description: "gradcam visualizations on used 505 jeans",
    component: JeanModelWithFixedLayout,
  },
  {
    slug: "synonyms",
    title: "synonym generator",
    description: "ten synonyms and three lines about any word",
    component: SynonymPage,
  },
  {
    slug: "synillion",
    title: "synillion",
    description: "a daily synonym game: rarer answers sink you deeper",
    component: Synillion,
  },
];

export const getToolBySlug = (slug: string): Tool | undefined =>
  tools.find((t) => t.slug === slug);
