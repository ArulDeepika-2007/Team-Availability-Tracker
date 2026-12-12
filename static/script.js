(() => {
  "use strict";

  const state = {
    members: [],
    filter: "all",
    search: "",
    pendingIds: new Set(),
  };

  const elements = {
    availableCount: document.getElementById("available-count"),
    totalCount: document.getElementById("total-count"),
    unavailableCount: document.getElementById("unavailable-count"),
    availabilityRate: document.getElementById("availability-rate"),
    availabilityProgress: document.getElementById("availability-progress"),
    lastUpdated: document.getElementById("last-updated"),
    membersGrid: document.getElementById("members-grid"),
    emptyState: document.getElementById("empty-state"),
    visibleSummary: document.getElementById("visible-summary"),
    filterCountAll: document.getElementById("filter-count-all"),
    filterCountAvailable: document.getElementById("filter-count-available"),
    filterCountUnavailable: document.getElementById("filter-count-unavailable"),
    filterButtons: document.querySelectorAll(".filter-btn"),
    searchInput: document.getElementById("search-input"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),
    refreshBtn: document.getElementById("refresh-btn"),
    errorBanner: document.getElementById("error-banner"),
    errorMessage: document.getElementById("error-message"),
    errorDismiss: document.getElementById("error-dismiss"),
  };

  function getInitials(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorBanner.hidden = false;
  }

  function hideError() {
    elements.errorBanner.hidden = true;
    elements.errorMessage.textContent = "";
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  function updateSummaryCounts() {
    const total = state.members.length;
    const available = state.members.filter((m) => m.available).length;
    const unavailable = total - available;
    const rate = total > 0 ? Math.round((available / total) * 100) : 0;

    elements.availableCount.textContent = String(available);
    elements.totalCount.textContent = String(total);
    elements.unavailableCount.textContent = String(unavailable);
    elements.availabilityRate.textContent = `${rate}%`;
    elements.availabilityProgress.style.width = `${rate}%`;

    elements.filterCountAll.textContent = String(total);
    elements.filterCountAvailable.textContent = String(available);
    elements.filterCountUnavailable.textContent = String(unavailable);
  }

  function getFilteredMembers() {
    const query = state.search.trim().toLowerCase();
    return state.members.filter((member) => {
      if (state.filter === "available" && !member.available) return false;
      if (state.filter === "unavailable" && member.available) return false;
      if (query) {
        const matchesName = member.name.toLowerCase().includes(query);
        const matchesRole = member.role.toLowerCase().includes(query);
        return matchesName || matchesRole;
      }
      return true;
    });
  }

  function applyCardAppearance(card, isAvailable) {
    card.classList.toggle("member-card--available", isAvailable);
    card.classList.toggle("member-card--unavailable", !isAvailable);

    const badgeText = card.querySelector(".status-badge__text");
    if (badgeText) {
      badgeText.textContent = isAvailable ? "Available" : "Not Available";
    }

    const labelText = card.querySelector(".toggle-label-text");
    if (labelText) {
      labelText.textContent = isAvailable ? "Available for tasks" : "Unavailable";
    }
  }

  function createMemberCard(member) {
    const card = document.createElement("article");
    card.className = "member-card";
    card.dataset.memberId = String(member.id);

    const top = document.createElement("div");
    top.className = "member-card__top";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = getInitials(member.name);
    avatar.setAttribute("aria-hidden", "true");

    const avatarDot = document.createElement("span");
    avatarDot.className = "avatar__dot";
    avatar.appendChild(avatarDot);

    const badge = document.createElement("span");
    badge.className = "status-badge";
    const badgeDot = document.createElement("span");
    badgeDot.className = "status-badge__dot";
    badgeDot.setAttribute("aria-hidden", "true");
    const badgeText = document.createElement("span");
    badgeText.className = "status-badge__text";
    badge.append(badgeDot, badgeText);

    top.append(avatar, badge);

    const info = document.createElement("div");
    info.className = "member-card__info";

    const nameEl = document.createElement("h3");
    nameEl.className = "member-name";
    nameEl.textContent = member.name;

    const roleEl = document.createElement("p");
    roleEl.className = "member-role";
    roleEl.textContent = member.role;

    info.append(nameEl, roleEl);

    const footer = document.createElement("div");
    footer.className = "member-card__footer";

    const toggleLabelText = document.createElement("span");
    toggleLabelText.className = "toggle-label-text";

    const switchLabel = document.createElement("label");
    switchLabel.className = "toggle-switch";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "toggle-switch__input";
    input.checked = member.available;
    input.setAttribute("role", "switch");
    input.setAttribute("aria-label", `Toggle availability for ${member.name}`);
    input.disabled = state.pendingIds.has(member.id);

    const track = document.createElement("span");
    track.className = "toggle-switch__track";
    const thumb = document.createElement("span");
    thumb.className = "toggle-switch__thumb";
    track.appendChild(thumb);

    switchLabel.append(input, track);
    footer.append(toggleLabelText, switchLabel);

    card.append(top, info, footer);
    applyCardAppearance(card, member.available);

    if (state.pendingIds.has(member.id)) {
      card.classList.add("is-updating");
    }

    input.addEventListener("change", () => {
      handleToggle(member.id, input, card);
    });

    return card;
  }

  function renderMembers() {
    const filtered = getFilteredMembers();
    elements.membersGrid.innerHTML = "";

    if (state.members.length === 0) {
      elements.emptyState.hidden = true;
      elements.visibleSummary.textContent = "0 members";
      const emptyDb = document.createElement("div");
      emptyDb.className = "loading-state";
      emptyDb.textContent = "No team members found.";
      elements.membersGrid.appendChild(emptyDb);
      updateSummaryCounts();
      return;
    }

    if (filtered.length === 0) {
      elements.emptyState.hidden = false;
    } else {
      elements.emptyState.hidden = true;
      const fragment = document.createDocumentFragment();
      filtered.forEach((member) => {
        fragment.appendChild(createMemberCard(member));
      });
      elements.membersGrid.appendChild(fragment);
    }

    elements.visibleSummary.textContent =
      filtered.length === state.members.length
        ? `${state.members.length} total`
        : `Showing ${filtered.length} of ${state.members.length}`;

    updateSummaryCounts();
  }

  async function handleToggle(memberId, inputElement, cardElement) {
    const member = state.members.find((m) => m.id === memberId);
    if (!member) return;

    const previousAvailable = member.available;

    // Prevent multiple simultaneous requests for the same member.
    if (state.pendingIds.has(memberId)) {
      inputElement.checked = previousAvailable;
      return;
    }

    const nextAvailable = inputElement.checked;
    state.pendingIds.add(memberId);
    inputElement.disabled = true;
    cardElement.classList.add("is-updating");
    hideError();

    try {
      const response = await fetch(`/members/${memberId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ available: nextAvailable }),
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok || !data || !data.member) {
        const reason = (data && data.error) || `Server responded with status ${response.status}`;
        throw new Error(reason);
      }

      // Update card and summary counts only after the server confirms success.
      member.available = Boolean(data.member.available);
      inputElement.checked = member.available;
      applyCardAppearance(cardElement, member.available);
      updateSummaryCounts();
      elements.lastUpdated.textContent = `Updated at ${formatTime(new Date())}`;

      // If an active availability filter hides this card after confirmation, re-render.
      if (state.filter !== "all") {
        renderMembers();
      }
    } catch (error) {
      // Revert the toggle to its previous state and display an error message.
      inputElement.checked = previousAvailable;
      applyCardAppearance(cardElement, previousAvailable);
      showError(`Failed to update ${member.name}'s availability: ${error.message}`);
    } finally {
      state.pendingIds.delete(memberId);
      // Re-enable only if this card is still mounted in the DOM.
      if (document.body.contains(inputElement)) {
        inputElement.disabled = false;
        cardElement.classList.remove("is-updating");
      }
    }
  }

  async function fetchMembers() {
    const icon = elements.refreshBtn.querySelector(".btn__icon");
    elements.refreshBtn.disabled = true;
    if (icon) icon.classList.add("is-spinning");

    try {
      const response = await fetch("/members", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Unable to load team members (status ${response.status})`);
      }
      const data = await response.json();
      if (!data || !Array.isArray(data.members)) {
        throw new Error("Invalid response format from server.");
      }
      state.members = data.members.map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        available: Boolean(m.available),
      }));
      hideError();
      renderMembers();
      elements.lastUpdated.textContent = `Synced at ${formatTime(new Date())}`;
    } catch (error) {
      showError(`Error loading team availability: ${error.message}`);
      elements.lastUpdated.textContent = "Sync failed";
      if (state.members.length === 0) {
        elements.membersGrid.innerHTML =
          '<div class="loading-state">Could not load team members. Please try syncing again.</div>';
      }
    } finally {
      elements.refreshBtn.disabled = false;
      if (icon) icon.classList.remove("is-spinning");
    }
  }

  function bindEvents() {
    elements.filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.filter || "all";
        elements.filterButtons.forEach((btn) => {
          const active = btn === button;
          btn.classList.toggle("filter-btn--active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        renderMembers();
      });
    });

    elements.searchInput.addEventListener("input", (event) => {
      state.search = event.target.value;
      renderMembers();
    });

    elements.resetFiltersBtn.addEventListener("click", () => {
      state.filter = "all";
      state.search = "";
      elements.searchInput.value = "";
      elements.filterButtons.forEach((btn) => {
        const active = btn.dataset.filter === "all";
        btn.classList.toggle("filter-btn--active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      renderMembers();
    });

    elements.refreshBtn.addEventListener("click", () => {
      fetchMembers();
    });

    elements.errorDismiss.addEventListener("click", hideError);
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    fetchMembers();
  });
})();
