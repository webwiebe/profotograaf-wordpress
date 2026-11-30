# Page builders

The plugin adds a gallery element to Elementor and to Divi 4. Both render through the same path as the gallery block. This document covers what loads, the controls, the rendering and the checks.

## Loading

`Modules\Elementor` waits for the `elementor/loaded` action (or runs at once when it already fired) and adds one callback to `elementor/widgets/register`. The widget class `Elementor_Gallery_Widget` extends an Elementor class, so nothing references it before that callback runs. Without Elementor the module adds an action that never fires, and no widget file and no builder base class is loaded. `Elementor_Test::test_without_elementor_nothing_of_it_is_loaded` asserts this in a separate process.

`Modules\Divi` does the same for Divi 4 on `et_builder_ready` (at once when that action already fired) and creates the module only when `ET_Builder_Module` exists. `Divi_Gallery_Module` extends that class, so it is referenced only from that callback. `Divi_Test::test_without_divi_nothing_of_it_is_loaded` asserts that nothing loads without Divi.

## The Elementor widget

Name `profotograaf_gallery`, title "Profotograaf Gallery", in the Basic category. Panel search keywords: gallery, photo, photography, portfolio, client gallery and profotograaf.

| Control | Stored as | Choices |
|---|---|---|
| Gallery | `gallery_id` | Galleries of the connected account, from the stored gallery list (`Gallery_Index::all()`). Opening Elementor makes no request to Profotograaf. |
| Layout | `layout` | Site default, Automatic, Grid, Masonry, Slideshow (the block's own layouts). |
| Columns | `columns` | Site default, 1 to 8. |
| Columns on tablets | `columns_tablet` | Site default, 1 to 8. |
| Columns on phones | `columns_mobile` | Site default, 1 to 4. |
| Lightbox | `lightbox` | Site default, On, Off. |

An empty value means the site default, as in the block and the shortcode.

## The Divi 4 module

Name "Profotograaf Gallery", slug `profotograaf_gallery`, `vb_support` on. The module has the same six fields as the widget, as select fields on the General tab, with choices from `Builder_Gallery`. The fonts and text design options are off.

### Divi 5

Divi 5 has a different module API. According to Elegant Themes' backward compatibility pages (written during the Divi 5 alpha and beta, so re-check them on a Divi 5 site), Divi 5 detects a Divi 4 module it has no native version of, loads the Divi 4 framework for that page and runs the module in legacy mode. The content, design and advanced settings stay available in the builder and an alert in the Content tab marks the legacy mode. The cost is speed: a page with one legacy module loads the whole Divi 4 framework, and design changes re-render through PHP.

The Divi 4 module therefore keeps working in Divi 5 without changes. `Divi_Test::test_legacy_mode_props_with_foreign_keys_render_the_same` pins the render path that legacy mode uses, and `test_the_fields_match_the_block_and_the_elementor_widget` pins the field names that saved content depends on. A native Divi 5 module is tracked in [#321](https://github.com/webwiebe/profotograaf-wordpress/issues/321) and gains the speed only. This has not been run on a Divi 5 site, since Divi is a paid theme.

## Rendering

Both builders call `Builder_Gallery::render()`, which cleans the stored values (`Builder_Gallery::attributes()`) and calls WordPress's `render_block()` for `profotograaf/gallery`. The element therefore gets the same consent check, wrapper and `Gallery_Renderer` output as the block, and the Elementor editor canvas shows the server render. The stored title and link of the gallery are passed as `galleryTitle` and `galleryUrl`, so the fallback link works as in the block.

## Checks

- Unit tests: `Builder_Gallery_Test` (cleaning, block parity, rendering), `Elementor_Test` and `Divi_Test` (loading, registration, controls, render). The builders' base classes are replaced by `tests/stubs/elementor.php` and `tests/stubs/divi.php`, which PHPStan also scans.
- E2E: `tests/e2e/elementor.spec.js` installs a pinned Elementor from wordpress.org, adds the widget to a page and checks the front end. It runs in the nightly E2E workflow with the other specs and skips when wordpress.org cannot be reached.

Divi is a paid theme, so no E2E spec runs it. The Divi module is covered by unit tests only.

## Not covered

- The Elementor add-ons directory listing is a submission by the owner.
- Divi 5 and the Divi visual builder UI. The preview is the server render of `render()`.
- The editor canvas check is limited to the server render. The spec does not drive the Elementor editor UI.

## Proof contract

- [ ] Without Elementor nothing of the module is loaded. Evidence: `tests/unit/Elementor_Test.php::test_without_elementor_nothing_of_it_is_loaded`.
- [ ] The Elementor widget hook waits for `elementor/loaded` and the widget registers. Evidence: `tests/unit/Elementor_Test.php::test_the_widget_hook_waits_for_elementor_to_load` and `tests/unit/Elementor_Test.php::test_it_registers_the_gallery_widget`.
- [ ] The widget has the documented name and keywords, and its controls match the block. Evidence: `tests/unit/Elementor_Test.php::test_the_widget_is_named_and_found_by_gallery_searches` and `tests/unit/Elementor_Test.php::test_the_controls_match_the_block`.
- [ ] Without Divi nothing of the module is loaded. Evidence: `tests/unit/Divi_Test.php::test_without_divi_nothing_of_it_is_loaded`.
- [ ] The Divi module is created when Divi is ready, or at once when it was ready first. Evidence: `tests/unit/Divi_Test.php::test_the_module_is_created_when_divi_is_ready` and `tests/unit/Divi_Test.php::test_the_module_is_created_at_once_when_divi_was_ready_first`.
- [ ] The Divi fields match the block and the Elementor widget. Evidence: `tests/unit/Divi_Test.php::test_the_fields_match_the_block_and_the_elementor_widget`.
- [ ] Divi 5 legacy mode props render the same as Divi 4 props. Evidence: `tests/unit/Divi_Test.php::test_legacy_mode_props_with_foreign_keys_render_the_same`.
- [ ] Stored values are cleaned to the block's attribute names, and values outside the choices fall back to the site default. Evidence: `tests/unit/Builder_Gallery_Test.php::test_attributes_use_the_block_attribute_names` and `tests/unit/Builder_Gallery_Test.php::test_values_outside_the_choices_fall_back_to_the_site_default`.
- [ ] Both builders render through the gallery block and hand it the stored title and link. Evidence: `tests/unit/Builder_Gallery_Test.php::test_render_goes_through_the_gallery_block` and `tests/unit/Builder_Gallery_Test.php::test_render_hands_the_stored_title_and_link_to_the_block`.
- [ ] The gallery picker lists galleries from the stored list and says so when there are none. Evidence: `tests/unit/Builder_Gallery_Test.php::test_choices_list_the_galleries_by_title` and `tests/unit/Elementor_Test.php::test_the_picker_says_when_there_are_no_galleries`.
- [ ] A visitor gets the gallery block markup with the chosen options from an Elementor page. Evidence: `tests/e2e/elementor.spec.js` (`a visitor gets the gallery block markup with the chosen options`).
- [ ] The Divi visual builder and a native Divi 5 module have no automated test. Evidence: none yet (manual: add the module on a Divi 5 site and compare the preview with the front end).
