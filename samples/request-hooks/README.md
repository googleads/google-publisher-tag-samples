# Request hooks

This example demonstrates how to run asynchronous tasks before each ad request
using the Google Publisher Tag (GPT) [`registerRequestHook()`][ref_register_request_hook]
method.

When you register a request hook, GPT automatically invokes your callback before
each outgoing ad request on the page, including initial [`display()`][ref_display]
calls, manual [`refresh()`][ref_refresh] calls, lazy-loaded fetches, and
GPT-managed refreshes. GPT passes the list of requested ad slots to each hook
and runs all registered hooks in parallel within a global timeout that the
[`requestHookTimeoutMs`][ref_request_hook_timeout_ms] property in the
[`googletag.setConfig()`][ref_set_config] method controls. The following table
lists the supported values for the `requestHookTimeoutMs` property:

| Value | Description |
| --- | --- |
| `"auto"` | Uses an optimized default timeout. GPT uses this default if you don't specify the `requestHookTimeoutMs` property. |
| Positive number | Sets a custom timeout in milliseconds for all registered request hooks. |
| `null` | Disables the timeout so that GPT waits indefinitely for all registered request hooks to resolve. Not recommended in production, because an unresolved hook prevents the ad request from proceeding. |

If a registered hook exceeds the timeout or rejects, GPT logs a message in the
[Google Publisher Console][guide_pubconsole] and proceeds with the ad request
using any configuration that you applied before the deadline.

Inside a request hook, you can await asynchronous data and update slot
configurations using standard GPT methods such as
[`Slot.setConfig()`][ref_slot_set_config] before GPT sends the ad request.
Calling the function that the `registerRequestHook()` method returns unregisters
the hook from subsequent ad requests.

One example use case that request hooks address is keeping slot targeting fresh
during GPT-managed automatic refreshes, where your page code doesn't directly
initiate the ad request. For instance, when your browser restores a page from
the back-forward cache (bfcache), GPT automatically refreshes viewable ad slots
through the [`AutoRefreshConfig.backForwardCache`][ref_back_forward_cache]
property and runs your registered hooks before sending the refresh request. To
test this behavior in the demo:

1.  Open the demo in a standalone window.
2.  Wait for the ad slots to load and become viewable.
3.  Click **Navigate Away**.
4.  Use your browser's **Back** button to return to the page.

Note: Request hooks are an open beta experimental feature.

## Usage notes

*   **Register hooks before requesting ads.** To run your hook on the initial ad
    request, call the `registerRequestHook()` method before calling the
    `display()` or `refresh()` methods, ideally during page setup before calling
    the [`enableServices()`][ref_enable_services] method.
*   **Avoid the `disableInitialLoad` and `refresh()` pattern.** You don't need
    to set the [`disableInitialLoad`][ref_disable_initial_load] property to
    `true` and manually call the `refresh()` method to wait for asynchronous
    targeting before the first ad request. When you register a request hook,
    GPT automatically waits for the hook to settle, up to the configured
    timeout, before sending the initial `display()` ad request.
*   **Scope work to the requested slots.** Always iterate over the `slots` array
    that the [`RequestHook`][ref_request_hook] callback receives rather than
    querying the [`getSlots()`][ref_get_slots] method. This helps ensure that
    single-slot `refresh()` calls and lazy-loaded fetches only fetch data and
    update targeting for the slots included in the current ad request.
*   **Keep hooks free of side effects.** Inside a request hook, only update
    configuration on the requested slots using methods such as the
    `Slot.setConfig()` method. Don't modify slot lifecycle or trigger new ad
    requests by calling the `display()`, `refresh()`, or
    [`destroySlots()`][ref_destroy_slots] methods from within a hook.
*   **Clear or overwrite targeting across refreshes.** Because GPT invokes
    registered hooks before every ad request, including automatic refreshes from
    the `AutoRefreshConfig.backForwardCache` and
    [`AutoRefreshConfig.heavyAds`][ref_heavy_ads] properties and manual
    `refresh()` calls, overwrite or clear per-request targeting keys on each run
    so that stale values don't persist if your asynchronous task returns no data
    on a subsequent refresh.
*   **Understand lazy loading and Single Request Architecture (SRA)
    interactions.** When you combine request hooks with the
    [`lazyLoad`][ref_lazy_load] property, GPT waits until a slot enters the
    [`fetchMarginPercent`][ref_fetch_margin_percent] threshold before invoking
    registered request hooks for that slot. However, if you enable SRA through
    the [`singleRequest`][ref_single_request] property and an initially visible
    slot triggers the initial batched request, GPT batches all defined slots
    into that initial request and passes them to the hook together.

[guide_pubconsole]: https://developers.google.com/publisher-tag/guides/publisher-console
[ref_back_forward_cache]: https://developers.google.com/publisher-tag/reference#googletag.config.AutoRefreshConfig.backForwardCache
[ref_destroy_slots]: https://developers.google.com/publisher-tag/reference#googletag.destroySlots
[ref_disable_initial_load]: https://developers.google.com/publisher-tag/reference#googletag.config.PageSettingsConfig.disableInitialLoad
[ref_display]: https://developers.google.com/publisher-tag/reference#googletag.display
[ref_enable_services]: https://developers.google.com/publisher-tag/reference#googletag.enableServices
[ref_fetch_margin_percent]: https://developers.google.com/publisher-tag/reference#googletag.config.LazyLoadConfig.fetchMarginPercent
[ref_get_slots]: https://developers.google.com/publisher-tag/reference#googletag.Service.getSlots
[ref_heavy_ads]: https://developers.google.com/publisher-tag/reference#googletag.config.AutoRefreshConfig.heavyAds
[ref_lazy_load]: https://developers.google.com/publisher-tag/reference#googletag.config.PageSettingsConfig.lazyLoad
[ref_refresh]: https://developers.google.com/publisher-tag/reference#googletag.PubAdsService.refresh
[ref_register_request_hook]: https://developers.google.com/publisher-tag/reference#googletag.PubAdsService.registerRequestHook
[ref_request_hook]: https://developers.google.com/publisher-tag/reference#googletag.RequestHook
[ref_request_hook_timeout_ms]: https://developers.google.com/publisher-tag/reference#googletag.config.PageSettingsConfig.requestHookTimeoutMs
[ref_set_config]: https://developers.google.com/publisher-tag/reference#googletag.setConfig
[ref_single_request]: https://developers.google.com/publisher-tag/reference#googletag.config.PageSettingsConfig.singleRequest
[ref_slot_set_config]: https://developers.google.com/publisher-tag/reference#googletag.Slot.setConfig
