// فیلتر دسته‌بندی ابزارها
const categoryButtons = document.querySelectorAll(".category");
const toolCards = document.querySelectorAll(".tool-card");
const searchInput = document.getElementById("search");

let selectedCategory = "all";

function filterTools() {
  const query = searchInput.value.trim().toLowerCase();

  toolCards.forEach(card => {
    const matchesCategory =
      selectedCategory === "all" ||
      card.dataset.category === selectedCategory;

    const matchesSearch = card.innerText.toLowerCase().includes(query);

    card.hidden = !(matchesCategory && matchesSearch);
  });
}

categoryButtons.forEach(button => {
  button.addEventListener("click", () => {
    categoryButtons.forEach(item => item.classList.remove("active"));
    button.classList.add("active");

    selectedCategory = button.dataset.category;
    filterTools();
  });
});

searchInput.addEventListener("input", filterTools);


// رمزساز
function generatePassword() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";

  const random = new Uint32Array(20);
  crypto.getRandomValues(random);

  const password = Array.from(random, n => chars[n % chars.length]).join("");

  document.getElementById("passwordResult").textContent = password;
}


// نمایش مشخصات فایل
document.getElementById("fileInput").addEventListener("change", event => {
  const file = event.target.files[0];
  const result = document.getElementById("fileResult");

  if (!file) return;

  const size = (file.size / 1024 / 1024).toFixed(2);
  result.textContent = `${file.name} — ${size} MB`;
});


// تغییر اندازه تصویر
function resizeImage() {
  const file = document.getElementById("imageInput").files[0];

  if (!file) {
    alert("اول یک تصویر انتخاب کن.");
    return;
  }

  const image = new Image();
  const url = URL.createObjectURL(file);

  image.onload = () => {
    const canvas = document.createElement("canvas");
    const maxWidth = 1000;
    const scale = Math.min(1, maxWidth / image.width);

    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);

    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(blob => {
      if (!blob) {
        alert("تبدیل تصویر انجام نشد.");
        URL.revokeObjectURL(url);
        return;
      }

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.getElementById("downloadImage");

      link.href = downloadUrl;
      link.download = "void-resized.png";
      link.textContent = "دانلود تصویر";
      link.hidden = false;

      URL.revokeObjectURL(url);
    }, "image/png");
  };

  image.onerror = () => {
    alert("فایل تصویر قابل خواندن نیست.");
    URL.revokeObjectURL(url);
  };

  image.src = url;
}


// مرتب‌سازی JSON
function formatJSON() {
  const input = document.getElementById("jsonInput").value;
  const output = document.getElementById("jsonResult");

  try {
    output.textContent = JSON.stringify(JSON.parse(input), null, 2);
  } catch {
    output.textContent = "JSON معتبر نیست!";
  }
}


// تبدیل Base64 با پشتیبانی از فارسی
function encodeBase64() {
  const text = document.getElementById("baseInput").value;
  const bytes = new TextEncoder().encode(text);

  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));

  document.getElementById("baseResult").textContent = btoa(binary);
}

function decodeBase64() {
  try {
    const input = document.getElementById("baseInput").value.trim();
    const binary = atob(input);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));

    document.getElementById("baseResult").textContent =
      new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    document.getElementById("baseResult").textContent = "کد Base64 معتبر نیست.";
  }
}


// شمارش کلمات
function countWords() {
  const text = document.getElementById("wordInput").value.trim();

  const words = text ? text.split(/\s+/).length : 0;
  const characters = text.length;

  document.getElementById("wordResult").textContent =
    `${words} کلمه | ${characters} کاراکتر`;
}


// تایمر تمرکز
let timerSeconds = 25 * 60;
let timerInterval = null;

function updateTimer() {
  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;

  document.getElementById("timerDisplay").textContent =
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
  if (timerInterval) return;

  timerInterval = setInterval(() => {
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      alert("آفرین! زمان تمرکز تموم شد 🎉");
      return;
    }

    timerSeconds--;
    updateTimer();
  }, 1000);
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 25 * 60;
  updateTimer();
}


// TOTP: تولید کد یک‌بارمصرف
function base32ToBytes(value) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = value.toUpperCase().replace(/[\s=]/g, "");

  let bits = "";

  for (const char of clean) {
    const index = alphabet.indexOf(char);
    if (index < 0) throw new Error("کلید Base32 معتبر نیست.");

    bits += index.toString(2).padStart(5, "0");
  }

  const bytes = [];

  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }

  return new Uint8Array(bytes);
}

async function generateTOTP() {
  const output = document.getElementById("totpResult");

  try {
    const secret = document.getElementById("totpSecret").value;
    const keyBytes = base32ToBytes(secret);

    const counter = Math.floor(Date.now() / 1000 / 30);

    const counterBytes = new ArrayBuffer(8);
    const view = new DataView(counterBytes);

    view.setUint32(4, counter, false);

    const key = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const signature = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, counterBytes)
    );

    const offset = signature[signature.length - 1] & 15;

    const binaryCode =
      ((signature[offset] & 127) << 24) |
      ((signature[offset + 1] & 255) << 16) |
      ((signature[offset + 2] & 255) << 8) |
      (signature[offset + 3] & 255);

    output.textContent = String(binaryCode % 1000000).padStart(6, "0");
  } catch (error) {
    output.textContent = error.message || "خطا در ساخت کد.";
  }
}


// چت VOID AI
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const sendButton = document.getElementById("sendButton");

const conversation = [];

function addMessage(text, role) {
  const message = document.createElement("div");
  message.className = `message ${role}`;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return message;
}

chatForm.addEventListener("submit", async event => {
  event.preventDefault();

  const message = chatInput.value.trim();
  if (!message) return;

  addMessage(message, "user");
  chatInput.value = "";
  sendButton.disabled = true;

  const loading = addMessage("در حال فکر کردن... ✦", "assistant");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        history: conversation.slice(-12)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "ارتباط با هوش مصنوعی برقرار نشد.");
    }

    loading.textContent = data.reply;

    conversation.push(
      { role: "user", content: message },
      { role: "assistant", content: data.reply }
    );

    if (conversation.length > 12) {
      conversation.splice(0, conversation.length - 12);
    }
  } catch (error) {
    loading.textContent = "خطا: " + error.message;
  } finally {
    sendButton.disabled = false;
    chatInput.focus();
  }
});

updateTimer();