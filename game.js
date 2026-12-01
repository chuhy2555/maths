const welcomeScreen = document.querySelector("#welcome");
const sceneScreen = document.querySelector("#scene");
const sceneRoot = document.querySelector("#scene");
const playground = document.querySelector("#playground");
const character = document.querySelector("#character");
const characterFace = document.querySelector("#character-face");
const sceneTitle = document.querySelector("#scene-title");
const sceneEyebrow = document.querySelector("#scene-eyebrow");
const sceneInstruction = document.querySelector("#scene-instruction");
const activityPrompt = document.querySelector("#activity-prompt");
const feedback = document.querySelector("#feedback");
const choices = document.querySelector("#choices");
const retryButton = document.querySelector("#retry-button");
const rainLayer = document.querySelector("#rain-layer");
const choiceButtons = [...document.querySelectorAll(".choice-button")];

const weatherSettings = {
  sunny: {
    title: "晴天出門囉",
    instruction: "太陽伯伯好熱情！點一點太陽，感受一下晴天吧。",
    prompt: "天氣好曬呀，帶哪一樣物品可以保護眼睛？",
    options: [
      { icon: "🕶️", label: "太陽眼鏡", correct: true },
      { icon: "🧥", label: "毛衣", correct: false },
    ],
    initialFace: "🙂",
    wrongFaces: ["😓", "🥵", "😵"],
    wrongMessages: [
      "咦，穿毛衣好像更熱了！試試看其他物品吧。",
      "越來越熱啦，小明滿頭大汗！",
      "小明熱得暈倒了！毛衣在大熱天不合適呀。",
    ],
    successFace: "😎",
    successMessage: "太好啦，眼睛無咁辛苦啦！太陽眼鏡可以保護眼睛。",
    weatherCaption: "☀️　暖暖的陽光",
  },
  rainy: {
    title: "雨天出門囉",
    instruction: "烏雲來了！點一點小人，看看雨天會發生甚麼事。",
    prompt: "下雨了，帶哪一樣物品可以遮雨？",
    options: [
      { icon: "☂️", label: "雨傘", correct: true },
      { icon: "🕶️", label: "太陽眼鏡", correct: false },
    ],
    initialFace: "🙂",
    wrongFaces: ["😕", "😟", "🥶"],
    wrongMessages: [
      "太陽眼鏡擋不到雨呀！小明的衣服開始濕了。",
      "雨水一直落，小明全身都濕透了！",
      "小明濕透又冷得發抖！下雨時要記得帶雨傘呀。",
    ],
    successFace: "😊",
    successMessage: "太好啦，雨傘擋住咗雨水！",
    weatherCaption: "🌧️　滴答滴答下雨",
  },
};

let currentWeather = null;
let wrongCount = 0;
let hasExperiencedWeather = false;
let rainAudioContext = null;
let rainSource = null;

function speakCantonese(message) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "yue-HK";
  utterance.rate = 0.88;
  const voices = window.speechSynthesis.getVoices();
  const cantoneseVoice = voices.find((voice) => /^yue(-|_)?hk$/i.test(voice.lang))
    || voices.find((voice) => /^zh(-|_)?hk$/i.test(voice.lang));
  if (cantoneseVoice) utterance.voice = cantoneseVoice;
  window.speechSynthesis.speak(utterance);
}

function setFeedback(message = "", tone = "") {
  feedback.textContent = message;
  feedback.className = `feedback${tone ? ` is-${tone}` : ""}`;
}

function showWeather(weather) {
  currentWeather = weather;
  wrongCount = 0;
  hasExperiencedWeather = false;
  const settings = weatherSettings[weather];

  stopRain();
  sceneRoot.className = `scene screen scene-${weather}`;
  playground.className = "playground";
  welcomeScreen.hidden = true;
  sceneScreen.hidden = false;
  sceneTitle.textContent = settings.title;
  sceneEyebrow.textContent = weather === "sunny" ? "任務 01　☀️" : "任務 02　🌧️";
  sceneInstruction.textContent = settings.instruction;
  activityPrompt.textContent = "先點擊小人，感受天氣，再選擇合適的物品。";
  characterFace.textContent = settings.initialFace;
  character.className = "character";
  document.querySelector("#weather-caption").textContent = settings.weatherCaption;
  document.querySelector("#sun-art").hidden = weather !== "sunny";
  document.querySelector("#sun-rays").hidden = weather !== "sunny";
  document.querySelector("#cloud-art").hidden = weather !== "rainy";
  document.querySelector("#puddle").hidden = weather !== "rainy";
  rainLayer.replaceChildren();

  settings.options.forEach((option, index) => {
    const button = choiceButtons[index];
    button.querySelector(".choice-icon").textContent = option.icon;
    button.querySelector(".choice-label").textContent = option.label;
    button.dataset.correct = String(option.correct);
    button.disabled = true;
    button.className = "choice-button";
  });

  choices.hidden = false;
  retryButton.hidden = true;
  setFeedback();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function buildRain() {
  const drops = document.createDocumentFragment();
  for (let index = 0; index < 32; index += 1) {
    const drop = document.createElement("span");
    drop.className = "raindrop";
    drop.style.left = `${(index * 37 + 8) % 100}%`;
    drop.style.animationDelay = `${(index % 9) * -0.13}s`;
    drop.style.animationDuration = `${650 + (index % 5) * 90}ms`;
    drops.append(drop);
  }
  rainLayer.replaceChildren(drops);
}

function playRain() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  if (!rainAudioContext) {
    rainAudioContext = new AudioContext();
    const buffer = rainAudioContext.createBuffer(1, rainAudioContext.sampleRate * 2, rainAudioContext.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) {
      channel[index] = (Math.random() * 2 - 1) * 0.22;
    }

    rainSource = rainAudioContext.createBufferSource();
    const filter = rainAudioContext.createBiquadFilter();
    const volume = rainAudioContext.createGain();
    rainSource.buffer = buffer;
    rainSource.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    volume.gain.value = 0.13;
    rainSource.connect(filter);
    filter.connect(volume);
    volume.connect(rainAudioContext.destination);
    rainSource.start();
  }
  if (rainAudioContext.state === "suspended") rainAudioContext.resume();
}

function stopRain() {
  if (rainSource) {
    rainSource.stop();
    rainSource.disconnect();
    rainSource = null;
  }
  rainAudioContext?.close();
  rainAudioContext = null;
}

function experienceWeather() {
  if (!currentWeather) return;
  const settings = weatherSettings[currentWeather];
  hasExperiencedWeather = true;
  playground.classList.add("active-weather");
  activityPrompt.textContent = settings.prompt;
  choiceButtons.forEach((button) => { button.disabled = false; });

  if (currentWeather === "sunny") {
    characterFace.textContent = "🥵";
    setFeedback("好熱啊！眼睛好辛苦啊！");
    speakCantonese("好熱啊！眼睛好辛苦啊！");
  } else {
    buildRain();
    playRain();
    characterFace.textContent = "😮";
    setFeedback("下雨了！聽聽雨聲，再幫小明選一樣物品。");
  }
}

function chooseItem(event) {
  const button = event.currentTarget;
  if (!currentWeather || !hasExperiencedWeather) return;
  const settings = weatherSettings[currentWeather];

  if (button.dataset.correct === "true") {
    choiceButtons.forEach((choice) => { choice.disabled = true; });
    button.classList.add("correct");
    characterFace.textContent = settings.successFace;
    character.classList.remove("fainted");
    setFeedback(settings.successMessage, "success");
    retryButton.hidden = false;
    speakCantonese(settings.successMessage);
    return;
  }

  wrongCount = Math.min(wrongCount + 1, settings.wrongMessages.length);
  const wrongFace = settings.wrongFaces[wrongCount - 1];
  const message = settings.wrongMessages[wrongCount - 1];
  button.classList.add("wrong");
  characterFace.textContent = wrongFace;
  setFeedback(message, wrongCount === settings.wrongMessages.length ? "danger" : "warning");

  if (currentWeather === "sunny" && wrongCount === settings.wrongMessages.length) {
    character.classList.add("fainted");
  }
  if (currentWeather === "rainy" && wrongCount >= 2) {
    playground.classList.add("drenched");
    character.classList.add("drenched-character");
  }
  if (wrongCount === settings.wrongMessages.length) {
    choiceButtons.forEach((choice) => { choice.disabled = true; });
    retryButton.hidden = false;
  }
}

function retryScenario() {
  if (currentWeather) showWeather(currentWeather);
}

document.querySelectorAll("[data-weather]").forEach((button) => {
  button.addEventListener("click", () => showWeather(button.dataset.weather));
});
playground.addEventListener("click", experienceWeather);
choiceButtons.forEach((button) => button.addEventListener("click", chooseItem));
retryButton.addEventListener("click", retryScenario);
document.querySelector("#back-button").addEventListener("click", () => {
  stopRain();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  currentWeather = null;
  sceneScreen.hidden = true;
  welcomeScreen.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  document.querySelector("#back-button").click();
});
window.addEventListener("beforeunload", stopRain);
