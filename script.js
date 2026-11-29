let cameraBtn = document.getElementById("cameraBtn");
let uploadBtn = document.getElementById("uploadBtn");

let imageInput = document.getElementById("imageInput");
let widthRange = document.getElementById("widthRange");
let brightnessRange = document.getElementById("brightnessRange");
let characterSelect = document.getElementById("characterSelect");
let invertBtn = document.getElementById("invertBtn");

let asciiText = document.getElementById("asciiText");
let status = document.getElementById("status");

let downloadBtn = document.getElementById("downloadBtn");
let copyBtn = document.getElementById("copyBtn");
let clearBtn = document.getElementById("clearBtn");
let resetBtn = document.getElementById("resetBtn");

let charCount = document.getElementById("charCount");
let modeText = document.getElementById("modeText");

let video = document.getElementById("video");
let startBtn = document.getElementById("startBtn");
let stopBtn = document.getElementById("stopBtn");

let cameraStatus = document.getElementById("cameraStatus");
let cameraPlaceholder = document.getElementById("cameraPlaceholder");

let asciiCharacters = "@#W$9876543210?!abc;:+=-,._ ";
let asciiWidth = 120;
let brightnessLevel = 0;
let currentImage = null;
let inverted = false;

let cameraStream = null;
let cameraRunning = false;
let cameraFrame = null;

let canvas = document.createElement("canvas");
let ctx = canvas.getContext("2d");

cameraBtn.addEventListener("click", function() {
    cameraBtn.classList.add("active");
    uploadBtn.classList.remove("active");
    modeText.textContent = "CAMERA";
    status.textContent = "CAMERA MODE";
});

uploadBtn.addEventListener("click", function() {
    uploadBtn.classList.add("active");
    cameraBtn.classList.remove("active");
    stopCamera();
    modeText.textContent = "IMAGE";
    status.textContent = "IMAGE MODE";
});

startBtn.addEventListener("click", async function() {
    try {
        stopCamera();

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false
        });

        video.srcObject = cameraStream;
        await video.play();

        cameraRunning = true;
        video.style.display = "block";
        cameraPlaceholder.style.display = "none";

        cameraStatus.textContent = "CONNECTED";
        status.textContent = "LIVE";

        cameraBtn.classList.add("active");
        uploadBtn.classList.remove("active");
        modeText.textContent = "CAMERA";

        showCamera();

    } catch(error) {
        cameraStatus.textContent = "ERROR";
        status.textContent = "CAMERA FAILED";
        console.log(error);
    }
});

stopBtn.addEventListener("click", function() {
    stopCamera();
});

function stopCamera() {
    cameraRunning = false;

    if (cameraFrame) {
        cancelAnimationFrame(cameraFrame);
        cameraFrame = null;
    }

    if (cameraStream) {
        cameraStream.getTracks().forEach(function(track) {
            track.stop();
        });

        cameraStream = null;
    }

    video.srcObject = null;
    video.style.display = "none";
    cameraPlaceholder.style.display = "block";

    cameraStatus.textContent = "OFFLINE";
    status.textContent = "READY";
}

function showCamera() {
    if (!cameraRunning) return;

    if (video.videoWidth === 0) {
        cameraFrame = requestAnimationFrame(showCamera);
        return;
    }

    let width = asciiWidth;
    let height = Math.round(video.videoHeight / video.videoWidth * width * 0.5);

    canvas.width = width;
    canvas.height = height;

    ctx.drawImage(video, 0, 0, width, height);

    let pixels = ctx.getImageData(0, 0, width, height).data;
    let asciiArt = "";

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let pixel = (y * width + x) * 4;

            let red = pixels[pixel];
            let green = pixels[pixel + 1];
            let blue = pixels[pixel + 2];

            let brightness = red * 0.299 + green * 0.587 + blue * 0.114;

            brightness += brightnessLevel;

            if (inverted) {
                brightness = 255 - brightness;
            }

            brightness = Math.max(0, Math.min(255, brightness));

            let charIndex = Math.floor(brightness / 256 * asciiCharacters.length);

            asciiArt += asciiCharacters[charIndex];
        }

        asciiArt += "\n";
    }

    asciiText.textContent = asciiArt;
    charCount.textContent = asciiArt.length;

    cameraFrame = requestAnimationFrame(showCamera);
}

imageInput.addEventListener("change", function() {
    let file = imageInput.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        status.textContent = "INVALID IMAGE";
        return;
    }

    stopCamera();

    cameraBtn.classList.remove("active");
    uploadBtn.classList.add("active");
    modeText.textContent = "IMAGE";

    let image = new Image();

    image.onload = function() {
        currentImage = image;
        convertToAscii(image);
        URL.revokeObjectURL(image.src);
    };

    image.onerror = function() {
        status.textContent = "IMAGE ERROR";
        URL.revokeObjectURL(image.src);
    };

    image.src = URL.createObjectURL(file);
    status.textContent = "CONVERTING...";
});

function convertToAscii(image) {
    let width = asciiWidth;
    let height = Math.round(image.height / image.width * width * 0.5);

    canvas.width = width;
    canvas.height = height;

    ctx.drawImage(image, 0, 0, width, height);

    let pixels = ctx.getImageData(0, 0, width, height).data;
    let asciiArt = "";

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let pixel = (y * width + x) * 4;

            let red = pixels[pixel];
            let green = pixels[pixel + 1];
            let blue = pixels[pixel + 2];

            let brightness = red * 0.299 + green * 0.587 + blue * 0.114;

            brightness += brightnessLevel;

            if (inverted) {
                brightness = 255 - brightness;
            }

            brightness = Math.max(0, Math.min(255, brightness));

            let charIndex = Math.floor(brightness / 256 * asciiCharacters.length);

            asciiArt += asciiCharacters[charIndex];
        }

        asciiArt += "\n";
    }

    asciiText.textContent = asciiArt;
    charCount.textContent = asciiArt.length;
    status.textContent = "DONE";
}

downloadBtn.addEventListener("click", function() {
    let art = asciiText.textContent;

    let file = new Blob([art], {
        type: "text/plain"
    });

    let link = document.createElement("a");

    link.href = URL.createObjectURL(file);
    link.download = "ascii-art.txt";
    link.click();

    URL.revokeObjectURL(link.href);
});

copyBtn.addEventListener("click", function() {
    let art = asciiText.textContent;

    navigator.clipboard.writeText(art).then(function() {
        status.textContent = "COPIED";
    }).catch(function() {
        status.textContent = "COPY FAILED";
    });
});

widthRange.addEventListener("input", function() {
    asciiWidth = Number(widthRange.value);

    if (currentImage) {
        convertToAscii(currentImage);
    }
});

brightnessRange.addEventListener("input", function() {
    brightnessLevel = Number(brightnessRange.value);

    if (currentImage) {
        convertToAscii(currentImage);
    }
});

characterSelect.addEventListener("change", function() {
    asciiCharacters = characterSelect.value;

    if (currentImage) {
        convertToAscii(currentImage);
    }
});

invertBtn.addEventListener("click", function() {
    inverted = !inverted;

    invertBtn.classList.toggle("active", inverted);

    if (currentImage) {
        convertToAscii(currentImage);
    }
});

document.querySelectorAll(".presetBtn").forEach(function(button) {
    button.addEventListener("click", function() {
        let preset = button.dataset.preset;

        if (preset === "normal") {
            characterSelect.selectedIndex = 0;
        }

        if (preset === "blocks") {
            characterSelect.selectedIndex = 1;
        }

        if (preset === "simple") {
            characterSelect.selectedIndex = 2;
        }

        if (preset === "binary") {
            characterSelect.selectedIndex = 3;
        }

        asciiCharacters = characterSelect.value;

        document.querySelectorAll(".presetBtn").forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        if (currentImage) {
            convertToAscii(currentImage);
        }

        status.textContent = "PRESET: " + preset.toUpperCase();
    });
});

resetBtn.addEventListener("click", function() {
    widthRange.value = 120;
    brightnessRange.value = 0;
    characterSelect.selectedIndex = 0;

    asciiWidth = 120;
    brightnessLevel = 0;
    asciiCharacters = characterSelect.value;
    inverted = false;

    invertBtn.classList.remove("active");

    document.querySelectorAll(".presetBtn").forEach(function(button) {
        button.classList.remove("active");
    });

    if (currentImage) {
        convertToAscii(currentImage);
    }

    status.textContent = "SETTINGS RESET";
});

clearBtn.addEventListener("click", function() {
    stopCamera();

    currentImage = null;
    asciiText.textContent = "SELECT AN IMAGE";
    status.textContent = "READY";
    charCount.textContent = "0";

    imageInput.value = "";
});

console.log("ASCII STUDIO READY");
