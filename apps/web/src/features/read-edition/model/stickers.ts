import applause from "../stickers/applause.svg";
import cinema from "../stickers/cinema.svg";
import clock from "../stickers/clock.svg";
import crowd from "../stickers/crowd.svg";
import driver from "../stickers/driver.svg";
import exhausted from "../stickers/exhausted.svg";
import grinch from "../stickers/grinch.svg";
import laugh from "../stickers/laugh.svg";
import lawyer from "../stickers/lawyer.svg";
import paper from "../stickers/paper.svg";
import penguin from "../stickers/penguin.svg";
import phone from "../stickers/phone.svg";
import pitch from "../stickers/pitch.svg";
import point from "../stickers/point.svg";
import punch from "../stickers/punch.svg";
import rain from "../stickers/rain.svg";
import twins from "../stickers/twins.svg";
import typing from "../stickers/typing.svg";
import wait from "../stickers/wait.svg";
import witness from "../stickers/witness.svg";

export type Sticker = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

function sticker(src: string, alt: string): Sticker {
  return { src, width: 124, height: 114, alt };
}

export const stickers = {
  applause: sticker(applause, "A delighted lilac cat clapping its paws"),
  cinema: sticker(cinema, "A starry-eyed carton of popcorn"),
  clock: sticker(clock, "A frantic red alarm clock ringing"),
  crowd: sticker(crowd, "Three cats gasping in unison"),
  driver: sticker(driver, "A startled cat gripping a steering wheel"),
  exhausted: sticker(exhausted, "A smiley face melting into a puddle"),
  grinch: sticker(grinch, "A mint green cat with a scheming grin"),
  laugh: sticker(laugh, "A pink cat laughing so hard it cries"),
  lawyer: sticker(lawyer, "A wide-eyed cat sweating in a shirt and tie"),
  paper: sticker(paper, "A sheet of evidence with one line circled in red"),
  penguin: sticker(penguin, "A penguin striding away in a red scarf"),
  phone: sticker(phone, "A horrified pigeon staring at a phone"),
  pitch: sticker(pitch, "A furious megaphone shouting at full volume"),
  point: sticker(point, "A laughing cat pointing straight at you"),
  punch: sticker(punch, "A dejected bicycle with two flat tyres"),
  rain: sticker(rain, "A gloomy blue cloud raining tears"),
  twins: sticker(twins, "Two identical cats pointing at each other"),
  typing: sticker(typing, "A determined cat pounding away at a laptop"),
  wait: sticker(wait, "A cobwebbed skull still waiting"),
  witness: sticker(witness, "A ginger cat giving a suspicious sideways glance"),
};

// Reply excerpts, including the composer’s recipient, need a text equivalent.
export function imageReply(sticker: Sticker) {
  return { sticker, text: sticker.alt };
}
