interface AmbientParticle {
  element: HTMLSpanElement;
  x: number;
  y: number;
  speed: number;
  sway: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  size: number;
  kind: "camera" | "star";
}

interface GalleryItem {
  source: string;
  alt: string;
  title: string;
  category: string;
  details: string;
}

interface CameraCursorElements {
  cursor: HTMLDivElement;
  icon: HTMLSpanElement;
  flash: HTMLDivElement;
}

type SessionType =
  | "Portrait"
  | "Event / Wedding"
  | "Product / Brand"
  | "Street / Lifestyle";

interface BookingFormData {
  clientName: string;
  sessionType: SessionType;
  preferredDate: string;
}

interface BookingModalState {
  dialog: HTMLDialogElement;
  form: HTMLFormElement;
  returnFocus: HTMLElement | null;
  closeTimer: number | null;
}

interface BookingEmailContent {
  subject: string;
  body: string;
}

const SESSION_TYPES: readonly SessionType[] = [
  "Portrait",
  "Event / Wedding",
  "Product / Brand",
  "Street / Lifestyle",
];

const cameraIcon = `
  <svg viewBox="0 0 32 24" fill="none" aria-hidden="true">
    <path d="M10 5.5 12 3h8l2 2.5h5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2h5Z" />
    <circle cx="16" cy="13" r="5" />
    <circle cx="16" cy="13" r="2" />
  </svg>
`;

const randomBetween = (minimum: number, maximum: number): number =>
  minimum + Math.random() * (maximum - minimum);

function initializeCameraCursor(): void {
  const cursor = document.querySelector<HTMLDivElement>("[data-camera-cursor]");
  const icon = cursor?.querySelector<HTMLSpanElement>(".camera-cursor__icon");
  const flash = document.querySelector<HTMLDivElement>("[data-camera-flash]");

  if (!cursor || !icon || !flash) return;

  const elements: CameraCursorElements = { cursor, icon, flash };
  const dialogs = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog"));
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let flashAnimation: Animation | null = null;
  let pulseAnimation: Animation | null = null;

  const syncOverlayLayer = (): void => {
    const parent = [...dialogs].reverse().find((dialog) => dialog.open) ?? document.body;
    if (elements.flash.parentElement !== parent || elements.cursor.parentElement !== parent) {
      parent.append(elements.flash, elements.cursor);
    }
  };

  if (dialogs.length > 0) {
    const overlayObserver = new MutationObserver(syncOverlayLayer);
    dialogs.forEach((dialog) => {
      overlayObserver.observe(dialog, {
        attributes: true,
        attributeFilter: ["open"],
      });
      dialog.addEventListener("close", syncOverlayLayer);
    });
  }

  const hideCursor = (): void => {
    elements.cursor.classList.remove("is-visible", "is-hovering");
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (!finePointer.matches || event.pointerType !== "mouse") {
      hideCursor();
      return;
    }

    elements.cursor.style.transform =
      `translate3d(${event.clientX + 12}px, ${event.clientY + 12}px, 0)`;
    elements.cursor.classList.add("is-visible");

    const target = event.target;
    const isHoveringInteractive =
      target instanceof Element &&
      target.closest("a, button, [role='button'], [data-gallery-index]") !== null;
    elements.cursor.classList.toggle("is-hovering", isHoveringInteractive);
  };

  const handlePointerLeave = (): void => {
    hideCursor();
  };

  const handlePointerDown = (event: PointerEvent): void => {
    if (!finePointer.matches || event.pointerType !== "mouse") return;

    elements.flash.style.setProperty("--flash-x", `${event.clientX}px`);
    elements.flash.style.setProperty("--flash-y", `${event.clientY}px`);
    flashAnimation?.cancel();
    pulseAnimation?.cancel();

    const duration = reducedMotion.matches ? 160 : 220;
    flashAnimation = elements.flash.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.18 },
        { opacity: 0 },
      ],
      { duration, easing: "ease-out" },
    );
    pulseAnimation = elements.icon.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.2)", offset: 0.32 },
        { transform: "scale(1)" },
      ],
      { duration, easing: "ease-out" },
    );
  };

  const updatePointerMode = (): void => {
    if (finePointer.matches) {
      document.documentElement.classList.add("has-camera-cursor");
    } else {
      document.documentElement.classList.remove("has-camera-cursor");
      hideCursor();
      flashAnimation?.cancel();
      pulseAnimation?.cancel();
    }
  };

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerdown", handlePointerDown, {
    capture: true,
    passive: true,
  });
  window.addEventListener("blur", handlePointerLeave);
  document.documentElement.addEventListener("pointerleave", handlePointerLeave);
  finePointer.addEventListener("change", updatePointerMode);
  updatePointerMode();
}

function createAmbientParticle(kind: AmbientParticle["kind"]): AmbientParticle {
  const element = document.createElement("span");
  element.className = `ambient-particle ambient-particle-${kind}`;
  element.setAttribute("aria-hidden", "true");

  if (kind === "camera") {
    element.innerHTML = cameraIcon;
  } else {
    element.textContent = "✦";
  }

  const particle: AmbientParticle = {
    element,
    x: randomBetween(0, window.innerWidth),
    y: randomBetween(0, window.innerHeight),
    speed: randomBetween(5, 13),
    sway: randomBetween(5, 18),
    phase: randomBetween(0, Math.PI * 2),
    rotation: randomBetween(-12, 12),
    rotationSpeed: randomBetween(-3, 3),
    size: kind === "camera" ? randomBetween(14, 21) : randomBetween(8, 15),
    kind,
  };

  element.style.setProperty("--particle-size", `${particle.size}px`);
  return particle;
}

function initializeAmbientBackground(): void {
  const layer = document.querySelector<HTMLDivElement>("[data-ambient]");
  if (!layer) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const particleCount = window.matchMedia("(max-width: 640px)").matches ? 6 : 10;
  const particles: AmbientParticle[] = Array.from({ length: particleCount }, (_, index) =>
    createAmbientParticle(index % 5 === 0 ? "camera" : "star"),
  );

  particles.forEach(({ element }) => layer.append(element));

  const positionParticle = (particle: AmbientParticle, time: number): void => {
    const sway = Math.sin(time * 0.00045 + particle.phase) * particle.sway;
    particle.element.style.transform =
      `translate3d(${particle.x + sway}px, ${particle.y}px, 0) ` +
      `rotate(${particle.rotation}deg)`;
  };

  particles.forEach((particle) => positionParticle(particle, 0));

  let animationFrame = 0;
  let previousTime = 0;
  let elapsedTime = 0;

  const animate = (time: number): void => {
    if (reducedMotion.matches || document.visibilityState !== "visible") {
      animationFrame = 0;
      previousTime = 0;
      return;
    }

    const delta = previousTime === 0 ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    elapsedTime += delta;

    particles.forEach((particle) => {
      particle.y += particle.speed * delta;
      particle.rotation += particle.rotationSpeed * delta;

      if (particle.y > window.innerHeight + particle.size) {
        particle.y = -particle.size;
        particle.x = randomBetween(0, window.innerWidth);
      }

      positionParticle(particle, elapsedTime * 1000);
    });

    animationFrame = window.requestAnimationFrame(animate);
  };

  const startAnimation = (): void => {
    if (
      animationFrame === 0 &&
      !reducedMotion.matches &&
      document.visibilityState === "visible"
    ) {
      animationFrame = window.requestAnimationFrame(animate);
    }
  };

  const stopAnimation = (): void => {
    if (animationFrame !== 0) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    previousTime = 0;
  };

  const handleVisibilityChange = (): void => {
    if (document.visibilityState === "visible") startAnimation();
    else stopAnimation();
  };

  const handleMotionChange = (): void => {
    if (reducedMotion.matches) stopAnimation();
    else startAnimation();
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  reducedMotion.addEventListener("change", handleMotionChange);
  startAnimation();
}

function initializeGallery(): void {
  const cards = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-gallery-index]"),
  );
  const lightbox = document.querySelector<HTMLDialogElement>("[data-lightbox]");
  const image = document.querySelector<HTMLImageElement>("[data-lightbox-image]");
  const title = document.querySelector<HTMLElement>("[data-lightbox-title]");
  const category = document.querySelector<HTMLElement>("[data-lightbox-category]");
  const details = document.querySelector<HTMLElement>("[data-lightbox-details]");
  const count = document.querySelector<HTMLElement>("[data-lightbox-count]");
  const closeButton = document.querySelector<HTMLButtonElement>("[data-lightbox-close]");
  const previousButton = document.querySelector<HTMLButtonElement>(
    "[data-lightbox-previous]",
  );
  const nextButton = document.querySelector<HTMLButtonElement>("[data-lightbox-next]");

  if (
    !lightbox ||
    !image ||
    !title ||
    !category ||
    !details ||
    !count ||
    !closeButton ||
    !previousButton ||
    !nextButton
  ) {
    console.error("The gallery lightbox could not initialize because required elements are missing.");
    return;
  }

  const items: GalleryItem[] = cards.map((card) => {
    const cardImage = card.querySelector<HTMLImageElement>("img");
    const { title: itemTitle, category: itemCategory, details: itemDetails } = card.dataset;

    if (!cardImage || !itemTitle || !itemCategory || !itemDetails) {
      throw new Error("Every gallery card must include an image, title, category, and details.");
    }

    return {
      source: cardImage.currentSrc || cardImage.src,
      alt: cardImage.alt,
      title: itemTitle,
      category: itemCategory,
      details: itemDetails,
    };
  });

  if (items.length === 0) return;

  let activeIndex = 0;

  const showImage = (index: number): void => {
    activeIndex = (index + items.length) % items.length;
    const item = items[activeIndex];
    image.src = item.source;
    image.alt = item.alt;
    title.textContent = item.title;
    category.textContent = item.category;
    details.textContent = item.details;
    count.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
  };

  cards.forEach((card, index) => {
    card.addEventListener("click", () => {
      showImage(index);
      lightbox.showModal();
    });
  });

  closeButton.addEventListener("click", () => lightbox.close());
  previousButton.addEventListener("click", () => showImage(activeIndex - 1));
  nextButton.addEventListener("click", () => showImage(activeIndex + 1));

  lightbox.addEventListener("click", (event: MouseEvent) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      lightbox.close();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      showImage(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showImage(activeIndex + 1);
    }
  });
}

function isSessionType(value: FormDataEntryValue | null): value is SessionType {
  return typeof value === "string" && SESSION_TYPES.some((sessionType) => sessionType === value);
}

function createGmailComposeUrl(data: BookingFormData): string {
  const { subject, body } = createBookingEmailContent(data);
  const composeUrl = new URL("https://mail.google.com/mail/");

  composeUrl.searchParams.set("view", "cm");
  composeUrl.searchParams.set("fs", "1");
  composeUrl.searchParams.set("to", "fatimadigitalstore1@gmail.com");
  composeUrl.searchParams.set("su", subject);
  composeUrl.searchParams.set("body", body);

  return composeUrl.toString();
}

function createBookingEmailContent(data: BookingFormData): BookingEmailContent {
  return {
    subject: `Photography enquiry — ${data.sessionType}`,
    body: [
      `Name: ${data.clientName}`,
      `Session type: ${data.sessionType}`,
      `Preferred date: ${data.preferredDate || "Flexible / not specified"}`,
    ].join("\n"),
  };
}

function createMailtoFallbackUrl(data: BookingFormData): string {
  const { subject, body } = createBookingEmailContent(data);
  const parameters = new URLSearchParams({ subject, body });

  return `mailto:fatimadigitalstore1@gmail.com?${parameters.toString()}`;
}

function closeBookingModal(state: BookingModalState): void {
  if (!state.dialog.open || state.closeTimer !== null) return;

  state.dialog.classList.remove("is-open");
  state.closeTimer = window.setTimeout(() => {
    state.dialog.close();
    state.closeTimer = null;
  }, 190);
}

function initializeBookingModal(): void {
  const openButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-booking-open]"),
  );
  const dialog = document.querySelector<HTMLDialogElement>("[data-booking-modal]");
  const form = document.querySelector<HTMLFormElement>("[data-booking-form]");
  const closeButton = document.querySelector<HTMLButtonElement>("[data-booking-close]");
  const submitButton = form?.querySelector<HTMLButtonElement>("[data-booking-submit]");
  const clientNameField = form?.querySelector<HTMLInputElement>('[name="clientName"]');
  const sessionTypeField = form?.querySelector<HTMLSelectElement>('[name="sessionType"]');
  const successMessage = document.querySelector<HTMLElement>("[data-booking-success]");
  const fallbackMessage = document.querySelector<HTMLElement>("[data-booking-fallback]");
  const gmailFallback = document.querySelector<HTMLAnchorElement>(
    "[data-booking-gmail-fallback]",
  );
  const mailtoFallback = document.querySelector<HTMLAnchorElement>("[data-booking-mailto]");

  if (
    openButtons.length === 0 ||
    !dialog ||
    !form ||
    !closeButton ||
    !submitButton ||
    !clientNameField ||
    !sessionTypeField ||
    !successMessage ||
    !fallbackMessage ||
    !gmailFallback ||
    !mailtoFallback
  ) {
    console.error("The booking form could not initialize because required elements are missing.");
    return;
  }

  const state: BookingModalState = {
    dialog,
    form,
    returnFocus: null,
    closeTimer: null,
  };

  openButtons.forEach((openButton) => {
    openButton.addEventListener("click", () => {
      if (dialog.open) return;

      const selectedSession = openButton.dataset.sessionType;
      if (selectedSession && isSessionType(selectedSession)) {
        sessionTypeField.value = selectedSession;
      }

      state.returnFocus = openButton;
      successMessage.hidden = true;
      fallbackMessage.hidden = true;
      dialog.showModal();
      clientNameField.focus();
      window.requestAnimationFrame(() => {
        if (dialog.open) dialog.classList.add("is-open");
      });
    });
  });

  closeButton.addEventListener("click", () => closeBookingModal(state));

  form.addEventListener("click", (event: MouseEvent) => {
    if (
      event.target instanceof Element &&
      event.target.closest("[data-booking-submit]")
    ) {
      event.stopPropagation();
    }
  });

  dialog.addEventListener("click", (event: MouseEvent) => {
    if (event.target === dialog) closeBookingModal(state);
  });

  dialog.addEventListener("cancel", (event: Event) => {
    event.preventDefault();
    closeBookingModal(state);
  });

  dialog.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeBookingModal(state);
    }
  });

  dialog.addEventListener("close", () => {
    dialog.classList.remove("is-open");
    if (state.closeTimer !== null) {
      window.clearTimeout(state.closeTimer);
      state.closeTimer = null;
    }
    if (state.returnFocus?.isConnected) state.returnFocus.focus();
    state.returnFocus = null;
  });

  form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    event.stopPropagation();

    const formData = new FormData(form);
    const clientName = formData.get("clientName");
    const sessionType = formData.get("sessionType");

    clientNameField.setCustomValidity(
      typeof clientName === "string" && clientName.trim()
        ? ""
        : "Please enter your name.",
    );

    if (!form.reportValidity() || typeof clientName !== "string" || !isSessionType(sessionType)) {
      return;
    }

    const getValue = (name: string): string => {
      const value = formData.get(name);
      return typeof value === "string" ? value.trim() : "";
    };

    const bookingData: BookingFormData = {
      clientName: clientName.trim(),
      sessionType,
      preferredDate: getValue("preferredDate"),
    };
    const gmailUrl = createGmailComposeUrl(bookingData);
    const gmailWindow = window.open(gmailUrl, "_blank");

    if (!gmailWindow || gmailWindow.closed) {
      gmailFallback.href = gmailUrl;
      mailtoFallback.href = createMailtoFallbackUrl(bookingData);
      successMessage.hidden = true;
      fallbackMessage.hidden = false;
      window.location.assign(gmailUrl);
      return;
    }

    gmailWindow.opener = null;
    fallbackMessage.hidden = true;
    successMessage.hidden = false;
  });
}

function initializeSectionNavigation(): void {
  const sectionLinks = document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  sectionLinks.forEach((link) => {
    const target = document.getElementById(link.hash.slice(1));

    if (!target) {
      console.error(`Navigation target "${link.hash}" does not exist.`);
      return;
    }

    link.addEventListener("click", (event: MouseEvent) => {
      event.preventDefault();

      if (window.location.hash !== link.hash) {
        window.history.pushState(null, "", link.hash);
      }

      target.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    });
  });
}

initializeCameraCursor();
initializeAmbientBackground();
initializeGallery();
initializeBookingModal();
initializeSectionNavigation();

const year = document.querySelector<HTMLElement>("[data-year]");
if (year) year.textContent = String(new Date().getFullYear());