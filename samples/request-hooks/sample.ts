/**
 * @license
 * Copyright 2026 Google LLC. All Rights Reserved.
 * SPDX-License-Identifier: Apache-2.0
 */

// Using @types/google-publisher-tag
// https://www.npmjs.com/package/@types/google-publisher-tag

window.googletag = window.googletag || {cmd: []};

let adSlot1: googletag.Slot|null = null;
let adSlot2: googletag.Slot|null = null;
let unregisterRequestHook: (() => void)|null = null;
let hookInvocationCount = 0;
const slotRequestCounts: Record<string, number> = {};
const INTERESTS = ['adventure', 'cruises', 'rail', 'beach'];

/**
 * Simulates fetching custom targeting data from an asynchronous source
 * before an ad request.
 */
async function fetchTargetingData():
    Promise<{interest: string; invocation: string}> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 150);
  });

  hookInvocationCount += 1;

  return {
    interest: INTERESTS[(hookInvocationCount - 1) % INTERESTS.length],
    invocation: String(hookInvocationCount),
  };
}

/**
 * Registers an asynchronous request hook that sets custom targeting on
 * every slot included in an outgoing ad request.
 */
function registerCustomTargetingHook() {
  if (unregisterRequestHook) return;

  unregisterRequestHook = googletag.pubads().registerRequestHook(
      async ({slots}) => {
        const targetingData = await fetchTargetingData();

        slots.forEach((slot) => {
          slot.setConfig({
            targeting: {
              interest: targetingData.interest,
              hook_invocation: targetingData.invocation,
            },
          });
        });
      },
      'gpt-sample-custom-targeting-hook');
}

googletag.cmd.push(() => {
  // Define ad slots.
  adSlot1 = googletag.defineSlot('/6355419/Travel/Europe', [300, 250], 'slot-1')!
                .addService(googletag.pubads());
  adSlot2 = googletag.defineSlot('/6355419/Travel/Europe', [300, 250], 'slot-2')!
                .addService(googletag.pubads());

  // Register the request hook before requesting ads so it runs prior to
  // both the initial ad request and any subsequent refreshes.
  registerCustomTargetingHook();

  // Enable Single Request Architecture (SRA), configure the maximum time
  // GPT waits for registered request hooks to complete, and ensure automatic
  // refreshes on back-forward cache (bfcache) restore remain enabled.
  googletag.setConfig({
    autoRefresh: {
      backForwardCache: true,
    },
    requestHookTimeoutMs: 'auto',
    singleRequest: true,
  });

  // Listen for outgoing ad requests to inspect the targeting set by hooks.
  googletag.pubads().addEventListener('slotRequested', (event) => {
    updateSlotStatus(event.slot);
  });

  // Enable services.
  googletag.enableServices();

  // [START request_ads]
  // Request and render all previously defined ad slots. Registered request
  // hooks automatically run and resolve before GPT sends the ad request.
  googletag.display('slot-1');
  // [END request_ads]
});

function updateSlotStatus(slot: googletag.Slot) {
  const slotId = slot.getSlotElementId();
  slotRequestCounts[slotId] = (slotRequestCounts[slotId] || 0) + 1;

  const targeting = slot.getConfig('targeting').targeting || {};
  const entries = Object.entries(targeting)
                      .filter(([, value]) => value != null)
                      .map(([key, value]) => `${key}=${value}`);

  document.getElementById(`${slotId}-hook-status`)!.textContent =
      unregisterRequestHook ? 'Registered' : 'Unregistered';
  document.getElementById(`${slotId}-targeting`)!.textContent =
      entries.length > 0 ? entries.join(', ') : 'None';
  document.getElementById(`${slotId}-requests`)!.textContent =
      String(slotRequestCounts[slotId]);
}

function refreshFirstSlot() {
  if (!adSlot1) return;
  googletag.cmd.push(() => {
    googletag.pubads().refresh([adSlot1!]);
  });
}

function refreshAllSlots() {
  googletag.cmd.push(() => {
    googletag.pubads().refresh();
  });
}

function toggleRequestHook(this: HTMLButtonElement) {
  const button = this;
  const isRegistered = button.getAttribute('data-registered') === 'true';

  googletag.cmd.push(() => {
    if (isRegistered) {
      // Unregister the hook from subsequent ad requests and clear hook keys.
      unregisterRequestHook?.();
      unregisterRequestHook = null;

      for (const slot of [adSlot1, adSlot2]) {
        slot?.setConfig({
          targeting: {
            interest: null,
            hook_invocation: null,
          },
        });
      }

      button.setAttribute('data-registered', 'false');
      button.textContent = 'Register Hook';
    } else {
      registerCustomTargetingHook();
      button.setAttribute('data-registered', 'true');
      button.textContent = 'Unregister Hook';
    }

    googletag.pubads().refresh();
  });
}
// [START request_ads]

// Register click event handlers.
document.getElementById('refreshSlot1Button')!.addEventListener(
    'click', refreshFirstSlot);
document.getElementById('refreshAllButton')!.addEventListener(
    'click', refreshAllSlots);
document.getElementById('toggleHookButton')!.addEventListener(
    'click', toggleRequestHook);
// [END request_ads]
