function safeText(value, fallback, maxLength) {
  return String(value ?? fallback)
    .replace(/[<>\u0000-\u001f]/g, "")
    .trim()
    .slice(0, maxLength) || fallback;
}

export function validateAddon(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Add-on must be a JSON object");
  }

  const id = String(input.id || "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id)) {
    throw new Error("id must use 2–40 lowercase letters, digits or hyphens");
  }

  const type = String(input.type || "");
  if (!["level", "cosmetic", "music", "movement"].includes(type)) {
    throw new Error("type must be level, cosmetic, music or movement");
  }

  const addon = {
    schema: 1,
    id,
    name: safeText(input.name, "Untitled add-on", 48),
    author: safeText(input.author, "Community", 32),
    version: safeText(input.version, "1.0.0", 16),
    description: safeText(input.description, "Community add-on for PLATWFC.", 180),
    type
  };

  if (type === "level") {
    if (!Array.isArray(input.platforms) || input.platforms.length < 1 || input.platforms.length > 24) {
      throw new Error("level add-ons need 1–24 platforms");
    }
    addon.platforms = input.platforms.map((platform, index) => {
      if (!platform || typeof platform !== "object") throw new Error(`platform ${index + 1} is invalid`);
      const number = (key, min, max) => {
        const value = Number(platform[key]);
        if (!Number.isFinite(value) || value < min || value > max) {
          throw new Error(`platform ${index + 1}: ${key} is out of range`);
        }
        return value;
      };
      const color = String(platform.color || "#70d49a");
      if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error(`platform ${index + 1}: color must be #RRGGBB`);
      return {
        x: number("x", -200, 200),
        z: number("z", -200, 200),
        width: number("width", 1, 24),
        depth: number("depth", 1, 24),
        height: number("height", -5, 60),
        color
      };
    });
  }

  if (type === "cosmetic") {
    const bodyColor = String(input.bodyColor || "#3b9d9a");
    const accentColor = String(input.accentColor || "#ffd36e");
    if (!/^#[0-9a-fA-F]{6}$/.test(bodyColor) || !/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
      throw new Error("cosmetic colors must use #RRGGBB format");
    }
    addon.bodyColor = bodyColor;
    addon.accentColor = accentColor;
  }

  if (type === "music") {
    const mood = String(input.mood || "adventure");
    if (!["adventure", "sunset", "arcade"].includes(mood)) {
      throw new Error("music mood must be adventure, sunset or arcade");
    }
    addon.mood = mood;
  }

  if (type === "movement") {
    const multiplier = (key, min, max) => {
      const value = input[key];
      if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
        throw new Error(`${key} must be a number from ${min} to ${max}`);
      }
      return value;
    };
    addon.speedMultiplier = multiplier("speedMultiplier", 1, 4);
    addon.sprintMultiplier = multiplier("sprintMultiplier", 1, 4);
    addon.accelerationMultiplier = multiplier("accelerationMultiplier", 1, 3);
  }

  return addon;
}
