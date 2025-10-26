let mic, fft;
let palette, bgColor, targetBgColor;
let bouncers = [];
let images = [];
let numBouncers = 3;

// Beat detection vars
let beatAvg = 0;
let beatDecay = 0.97;
let beatHoldFrames = 20; // Frames to "hold" pulse on beat
let beatThreshold = 1.18; // Sensitivity: 1.1~1.2 for music, higher = fewer pulses
let beatHold = 0;
let onBeat = false;

function preload() {
  images[0] = loadImage('tent.png');
  images[1] = loadImage('clown.png');
  images[2] = loadImage('party.png');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(RGB);

  palette = [
    color(32, 32, 240),   // Blue
    color(255, 244, 67),  // Yellow
    color(241, 36, 140),  // Magenta
    color(44, 255, 252),  // Aqua
    color(255, 123, 28),  // Orange
    color(151, 43, 255),  // Purple
    color(0, 255, 61),    // Green
    color(255, 0, 0),     // Red
  ];

  bgColor = palette[0];
  targetBgColor = palette[0];

  mic = new p5.AudioIn();
  mic.start();
  fft = new p5.FFT(0.75, 1024);
  fft.setInput(mic);

  for (let i = 0; i < numBouncers; i++) {
    bouncers.push(new Bouncer(images[i], random(width), random(height)));
  }
}

function draw() {
  // --- Beat detection ---
  let spectrum = fft.analyze();
  let bass = fft.getEnergy('bass') / 255;
  let mid = fft.getEnergy('mid') / 255;
  // You can try other combos too
  let energy = (bass + mid) / 2; // could just use bass for strong beats

  // Simple running average
  beatAvg = lerp(beatAvg, energy, 1 - beatDecay);

  // If energy is much higher than average and we haven't just detected a beat
  if (energy > beatAvg * beatThreshold && beatHold <= 0) {
    onBeat = true;
    // Pick a NEW palette color not the same as previous (or random)
    let nextIdx; do {
      nextIdx = floor(random(palette.length));
    } while (palette[nextIdx] === targetBgColor);
    targetBgColor = palette[nextIdx];

    beatHold = beatHoldFrames;
  } else {
    onBeat = false;
  }
  // Decay pulse hold
  if (beatHold > 0) beatHold--;

  // Pulse background color (sudden on beat, slowly interpolated otherwise)
  if (onBeat) {
    bgColor = targetBgColor;
  } else {
    bgColor = lerpColor(bgColor, targetBgColor, 0.15);
  }
  background(bgColor);

  for (let b of bouncers) {
    b.update(energy, onBeat);
    b.display();
  }
}

// Animated PNG bouncer, can pulse on beat!
class Bouncer {
  constructor(img, x, y) {
    this.img = img;
    this.x = x;
    this.y = y;
    this.w = img.width;
    this.h = img.height;
    let angle = random(TWO_PI);
    this.baseSpeed = random(2, 5);
    this.vxNorm = cos(angle);
    this.vyNorm = sin(angle);
    this.speed = this.baseSpeed;
    this.beatPulse = 1;
  }

  update(energy, onBeat) {
    // On beat, "kick" up the pulse
    if (onBeat) {
      this.beatPulse = 1.5; // how much to "pop" scale on the beat
    } else {
      this.beatPulse = lerp(this.beatPulse, 1, 0.25);
    }

    // Audio affects speed (bonus: a little more velocity on beat)
    let scale = map(energy, 0, 1, 1, 3);
    this.speed = this.baseSpeed * scale;

    this.x += this.vxNorm * this.speed;
    this.y += this.vyNorm * this.speed;

    // Bounce
    if (this.x < 0) { this.x = 0; this.vxNorm *= -1; }
    if (this.x > width - this.w) { this.x = width - this.w; this.vxNorm *= -1; }
    if (this.y < 0) { this.y = 0; this.vyNorm *= -1; }
    if (this.y > height - this.h) { this.y = height - this.h; this.vyNorm *= -1; }
  }

  display() {
    push();
    translate(this.x + this.w / 2, this.y + this.h / 2);
    scale(this.beatPulse);
    imageMode(CENTER);
    image(this.img, 0, 0);
    pop();
  }
}