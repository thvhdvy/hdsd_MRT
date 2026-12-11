document.addEventListener("DOMContentLoaded", () => {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const dotsContainer = document.getElementById("progress-dots");
  const timeEl = document.getElementById("live-time");
  const dateEl = document.getElementById("live-date");

  let currentSlideIdx = 0;
  let stepTimer = null;
  let isPaused = false;

  // 1. Đồng hồ thời gian thực tiếng Việt
  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    timeEl.textContent = `${hours}:${minutes}`;

    const days = ["CHỦ NHẬT", "THỨ HAI", "THỨ BA", "THỨ TƯ", "THỨ NĂM", "THỨ SÁU", "THỨ BẢY"];
    dateEl.textContent = `${days[now.getDay()]}, ${now.getDate()} THÁNG ${now.getMonth() + 1}`;
  }

  updateClock();
  setInterval(updateClock, 1000);

  // 2. Tạo thanh tiến trình cho 2 slide
  const dotFills = slides.map((_, idx) => {
    const btn = document.createElement("button");
    btn.className = "dot-item";
    btn.setAttribute("aria-label", `Chuyển đến trang ${idx + 1}`);

    const fill = document.createElement("span");
    fill.className = "dot-fill";
    btn.appendChild(fill);

    btn.addEventListener("click", () => startSlide(idx, 0));
    dotsContainer.appendChild(btn);
    return fill;
  });

  // 3. Tính toán vị trí tương đối trên bánh xe lăn vòng tròn (-2, -1, 0, +1, +2)
  function getCircularOffset(itemIndex, activeIndex, total) {
    let diff = itemIndex - activeIndex;
    const half = Math.floor(total / 2);
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  }

  // 4. Đồng bộ bánh xe lăn bên trái và điểm sáng trên ảnh bên phải
  function renderWheelStep(slideEl, slideIndex, stepIndex) {
    const wheelItems = Array.from(slideEl.querySelectorAll(".wheel-item"));
    const markers = Array.from(slideEl.querySelectorAll(".pulse-hotspot, .toolbar-zone-box"));
    const total = wheelItems.length;
    if (!total) return;

    const activePairId = wheelItems[stepIndex].dataset.pair;

    // Cập nhật vị trí từng thẻ trên bánh xe lăn
    wheelItems.forEach((item, idx) => {
      const offset = getCircularOffset(idx, stepIndex, total);
      if (offset >= -2 && offset <= 2) {
        item.setAttribute("data-wheel-pos", String(offset));
      } else {
        item.setAttribute("data-wheel-pos", "hidden");
      }
    });

    // Bật sáng đúng nút / vùng đánh dấu tương ứng trên ảnh
    markers.forEach((marker) => {
      const isMatch = marker.dataset.pair === activePairId;
      marker.classList.toggle("is-paired-active", isMatch);
    });

    // Cập nhật bộ đếm (ví dụ: 1 / 7)
    const counterEl = document.getElementById(`counter-slide-${slideIndex}`);
    if (counterEl) {
      counterEl.textContent = `${stepIndex + 1} / ${total}`;
    }
  }

  // 5. Chạy lần lượt từng nút trên slide, hết nút cuối tự động sang slide tiếp theo
  function startSlide(slideIndex, initialStep = 0) {
    clearTimeout(stepTimer);

    slides.forEach((s, i) => {
      s.classList.toggle("active", i === slideIndex);
      dotFills[i].style.transition = "none";
      dotFills[i].style.width = i < slideIndex ? "100%" : "0%";
    });

    currentSlideIdx = slideIndex;
    const activeSlide = slides[currentSlideIdx];
    const wheelItems = Array.from(activeSlide.querySelectorAll(".wheel-item"));
    const totalSteps = wheelItems.length;
    const stepDuration = Number(activeSlide.dataset.stepDuration) || 3500;
    const totalSlideDuration = totalSteps * stepDuration;

    let currentStep = initialStep;
    renderWheelStep(activeSlide, currentSlideIdx, currentStep);

    // Chạy thanh tiến trình tổng của slide
    const remainingDuration = (totalSteps - currentStep) * stepDuration;
    const startPercent = (currentStep / totalSteps) * 100;
    dotFills[currentSlideIdx].style.width = `${startPercent}%`;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!isPaused) {
          dotFills[currentSlideIdx].style.transition = `width ${remainingDuration}ms linear`;
          dotFills[currentSlideIdx].style.width = "100%";
        }
      });
    });

    function scheduleNextStep() {
      if (isPaused) return;
      stepTimer = setTimeout(() => {
        currentStep += 1;
        if (currentStep < totalSteps) {
          renderWheelStep(activeSlide, currentSlideIdx, currentStep);
          scheduleNextStep();
        } else {
          // Đã lăn hết tất cả các nút của slide -> chuyển sang slide kế tiếp
          const nextSlide = (currentSlideIdx + 1) % slides.length;
          startSlide(nextSlide, 0);
        }
      }, stepDuration);
    }

    scheduleNextStep();
  }

  // 6. Cho phép bấm trực tiếp vào thẻ bánh xe hoặc nút trên ảnh để xoay tới ngay
  slides.forEach((slideEl, sIdx) => {
    const wheelItems = Array.from(slideEl.querySelectorAll(".wheel-item"));
    slideEl.querySelectorAll("[data-pair]").forEach((el) => {
      el.addEventListener("click", () => {
        const pairId = el.dataset.pair;
        const targetStep = wheelItems.findIndex((item) => item.dataset.pair === pairId);
        if (targetStep !== -1) {
          startSlide(sIdx, targetStep);
        }
      });
    });
  });

  // 7. Phím tắt điều khiển khi kiểm tra
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      startSlide((currentSlideIdx + 1) % slides.length, 0);
    } else if (e.key === "ArrowLeft") {
      startSlide((currentSlideIdx - 1 + slides.length) % slides.length, 0);
    } else if (e.key === " ") {
      e.preventDefault();
      isPaused = !isPaused;
      if (isPaused) {
        clearTimeout(stepTimer);
        const computedWidth = getComputedStyle(dotFills[currentSlideIdx]).width;
        dotFills[currentSlideIdx].style.transition = "none";
        dotFills[currentSlideIdx].style.width = computedWidth;
      } else {
        const activeSlide = slides[currentSlideIdx];
        const wheelItems = Array.from(activeSlide.querySelectorAll(".wheel-item"));
        const activeStep = wheelItems.findIndex((el) => el.getAttribute("data-wheel-pos") === "0");
        startSlide(currentSlideIdx, activeStep >= 0 ? activeStep : 0);
      }
    }
  });

  startSlide(0, 0);
});