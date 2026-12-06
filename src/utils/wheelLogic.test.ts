import test from 'node:test';
import assert from 'node:assert/strict';
import {
  flavorWheelDataset,
  descriptorById,
  formatLocaleDigits,
  getBreadcrumbPath,
  getChildren,
  getMatchStatusLabel,
  getReferenceTypeLabel,
  getRingLabel,
  searchDescriptors,
  getDescriptorsByStatus,
  getOfficialPdfUrl,
  resolveCvaTraining,
  toPersianDigits,
  validateWheelDataset,
} from './wheelData';
import {
  cameraToViewBox,
  clampCameraPan,
  computePinchCamera,
  computeSectorFocusCamera,
  describeAnnularWedge,
  getKeyboardNavigationTarget,
  MAX_WHEEL_ZOOM,
  MIN_WHEEL_ZOOM,
  polarToCartesian,
} from './wheelGeometry';

test('dataset contains all 110 SCA Flavor Wheel blocks with zero integrity errors', () => {
  const errors = validateWheelDataset(flavorWheelDataset);
  assert.deepEqual(errors, []);

  const ring1 = flavorWheelDataset.descriptors.filter((d) => d.ring === 1);
  const ring2 = flavorWheelDataset.descriptors.filter((d) => d.ring === 2);
  const ring3 = flavorWheelDataset.descriptors.filter((d) => d.ring === 3);

  assert.equal(ring1.length, 9);
  assert.equal(ring2.length, 28);
  assert.equal(ring3.length, 73);
  assert.equal(flavorWheelDataset.descriptors.length, 110);
  assert.equal(flavorWheelDataset.wheelImage.pathFa, '/assets/flavor-wheel-fa.svg');
  assert.equal(flavorWheelDataset.wheelImage.pathEn, '/assets/flavor-wheel-en.svg');
});

test('Lemon test case (Fruity -> Citrus Fruit -> Lemon) matches WCR 2.0 page 21 accurately', () => {
  const lemon = descriptorById.get('fruity__citrus-fruit__lemon');
  assert.ok(lemon, 'Lemon descriptor must exist');
  assert.equal(lemon.enName, 'Lemon');
  assert.equal(lemon.faName, 'لیمو');
  assert.equal(lemon.matchStatus, 'exact');
  assert.equal(lemon.page, 21);
  assert.equal(
    getOfficialPdfUrl(lemon.page),
    '/assets/aistudio/20170622_WCR_Sensory_Lexicon_2-0-1_fb2f016f.pdf#page=21'
  );

  const path = getBreadcrumbPath(lemon.id);
  assert.deepEqual(
    path.map((n) => n.enName),
    ['Fruity', 'Citrus Fruit', 'Lemon']
  );
  assert.deepEqual(
    path.map((n) => n.faName),
    ['میوه‌ای', 'مرکبات', 'لیمو']
  );

  assert.equal(lemon.references.length, 3);
  assert.equal(lemon.references[0].sample, 'Fresh lemon juice');
  assert.equal(lemon.references[0].type, 'Aroma');
  assert.equal(lemon.references[0].intensity, 5.0);

  assert.equal(lemon.references[1].sample, 'Fresh lemon juice');
  assert.equal(lemon.references[1].type, 'Flavor');
  assert.equal(lemon.references[1].intensity, 7.0);

  assert.equal(lemon.references[2].sample, "Le Nez du Café n. 15 ‘lemon’");
  assert.equal(lemon.references[2].type, 'Aroma');
  assert.equal(lemon.references[2].intensity, 5.5);
});

test('ambiguous and category-only blocks never guess definitions, intensities, or page numbers', () => {
  const reviewItems = getDescriptorsByStatus('needs_review');
  const categoryItems = getDescriptorsByStatus('category_only');

  assert.equal(reviewItems.length, 4);
  assert.equal(categoryItems.length, 7);

  for (const item of [...reviewItems, ...categoryItems]) {
    assert.equal(item.page, null, `${item.id} must not guess page`);
    assert.equal(item.definitionFa, null, `${item.id} must not guess Persian definition`);
    assert.equal(item.references.length, 0, `${item.id} must not guess references`);
    assert.ok(getChildren(item.id).length > 0, `${item.id} should expose sub-branches`);
  }
});

test('bilingual Persian and English search normalizes characters and ranks exact matches first', () => {
  const lemonEn = searchDescriptors('lemon');
  assert.equal(lemonEn[0]?.id, 'fruity__citrus-fruit__lemon');

  const lemonFa = searchDescriptors('لیمو');
  assert.equal(lemonFa[0]?.id, 'fruity__citrus-fruit__lemon');

  // Arabic Yeh / Kaf normalization
  const cloveArabicKaf = searchDescriptors('ميخك');
  assert.equal(cloveArabicKaf[0]?.id, 'spices__brown-spice__clove');
});

test('polar geometry and keyboard navigation handle wraparound and cross-ring moves', () => {
  const top = polarToCartesian(500, 500, 100, 0);
  assert.ok(Math.abs(top.x - 500) < 0.001);
  assert.ok(Math.abs(top.y - 400) < 0.001);

  const floral = descriptorById.get('floral')!;
  const pathStr = describeAnnularWedge(500, 500, 95, 148, floral.startAngle, floral.endAngle);
  assert.ok(pathStr.startsWith('M ') && pathStr.endsWith('Z'));

  const lemon = descriptorById.get('fruity__citrus-fruit__lemon')!;
  const parent = getKeyboardNavigationTarget(
    lemon,
    'inward',
    flavorWheelDataset.descriptors,
    descriptorById
  );
  assert.equal(parent?.id, 'fruity__citrus-fruit');

  const nextOuter = getKeyboardNavigationTarget(
    lemon,
    'next',
    flavorWheelDataset.descriptors,
    descriptorById
  );
  assert.equal(nextOuter?.id, 'fruity__citrus-fruit__lime');

  assert.equal(toPersianDigits(21), '۲۱');
});

test('progressive drill-down camera enlarges inner-to-outer sectors and keeps pan clamped', () => {
  const center = flavorWheelDataset.wheelImage.center;
  const fruity = descriptorById.get('fruity')!;
  const citrus = descriptorById.get('fruity__citrus-fruit')!;
  const lemon = descriptorById.get('fruity__citrus-fruit__lemon')!;
  const floral = descriptorById.get('floral')!;

  const cam1 = computeSectorFocusCamera(fruity, center);
  const cam2 = computeSectorFocusCamera(citrus, center);
  const cam3 = computeSectorFocusCamera(lemon, center);
  const camFloral = computeSectorFocusCamera(floral, center);

  // Progressive zoom deepens from Ring 1 -> Ring 2 -> Ring 3
  assert.ok(cam1.zoom > 1.5 && cam1.zoom < cam2.zoom);
  assert.ok(cam2.zoom < cam3.zoom && cam3.zoom <= MAX_WHEEL_ZOOM);

  // Fruity sits in the upper-right quadrant (11°..75°), so pan shifts left (negative X) and down (positive Y)
  assert.ok(cam1.panX < 0, `expected negative panX for Fruity, got ${cam1.panX}`);
  assert.ok(cam1.panY > 0, `expected positive panY for Fruity, got ${cam1.panY}`);

  // Floral wraps across 355°..11° (12 o'clock), so panY must shift downward (positive) and panX stays near 0
  assert.ok(camFloral.panY > 10, `expected positive panY for top wraparound Floral, got ${camFloral.panY}`);
  assert.ok(Math.abs(camFloral.panX) < 8, `expected near-zero panX for Floral, got ${camFloral.panX}`);

  // Pan clamping enforces exact zero at 1x and tight bounds when zoomed
  assert.deepEqual(clampCameraPan(25, -40, 1), { panX: 0, panY: 0 });
  const clamped2x = clampCameraPan(90, -90, 2);
  assert.equal(clamped2x.panX, 25);
  assert.equal(clamped2x.panY, -25);
});

test('pinch-to-zoom camera pins the focal point under fingers and respects zoom bounds', () => {
  const startCam = { zoom: 1, panX: 0, panY: 0 };
  // Pinch centered at (20, -10) while scaling 2x keeps wheel point (20, -10) at screen (20, -10)
  const zoomed = computePinchCamera(startCam, { x: 20, y: -10 }, { x: 20, y: -10 }, 2);
  assert.equal(zoomed.zoom, 2);
  assert.ok(Math.abs(zoomed.panX - -10) < 0.001);
  assert.ok(Math.abs(zoomed.panY - 5) < 0.001);

  // Zooming out below 1x clamps cleanly to MIN_WHEEL_ZOOM with zero pan
  const zoomedOut = computePinchCamera(zoomed, { x: 0, y: 0 }, { x: 0, y: 0 }, 0.2);
  assert.equal(zoomedOut.zoom, MIN_WHEEL_ZOOM);
  assert.equal(zoomedOut.panX, 0);
  assert.equal(zoomedOut.panY, 0);

  // Zooming past max clamps to MAX_WHEEL_ZOOM
  const overZoomed = computePinchCamera(startCam, { x: 0, y: 0 }, { x: 0, y: 0 }, 10);
  assert.equal(overZoomed.zoom, MAX_WHEEL_ZOOM);
});

test('SCA CVA olfactory examples resolve directly on CATA categories and inherit cleanly on Ring 3 leaves', () => {
  assert.equal(
    flavorWheelDataset.officialCvaExamplesUrl,
    'https://sca.coffee/value-assessment/olfactory-examples'
  );

  // Direct CVA CATA category (Ring 2 Citrus Fruit)
  const citrusCva = resolveCvaTraining('fruity__citrus-fruit');
  assert.ok(citrusCva);
  assert.equal(citrusCva.source, 'direct');
  assert.equal(citrusCva.cva.mainCategoryEn, 'Fruity');
  assert.equal(citrusCva.cva.subCategoryEn, 'Citrus Fruit');
  assert.ok(citrusCva.cva.examples.some((e) => e.kind === 'supermarket'));
  assert.ok(citrusCva.cva.examples.some((e) => e.kind === 'sensory_kit'));

  // Inherited CVA CATA category (Ring 3 Lemon -> Citrus Fruit)
  const lemonCva = resolveCvaTraining('fruity__citrus-fruit__lemon');
  assert.ok(lemonCva);
  assert.equal(lemonCva.source, 'inherited');
  assert.equal(lemonCva.owner.id, 'fruity__citrus-fruit');

  // Category-only WCR block (Spices) still keeps WCR page/definition/references null while offering CVA training examples
  const spices = descriptorById.get('spices')!;
  assert.equal(spices.matchStatus, 'category_only');
  assert.equal(spices.page, null);
  assert.equal(spices.references.length, 0);
  const spicesCva = resolveCvaTraining('spices');
  assert.ok(spicesCva && spicesCva.source === 'direct');
  assert.equal(spicesCva.cva.mainCategoryEn, 'Spice');
});

test('cameraToViewBox maps zoom and clamped pan accurately inside [0, viewBoxSize]', () => {
  const full = cameraToViewBox({ zoom: 1, panX: 0, panY: 0 }, 1000);
  assert.deepEqual(full, { x: 0, y: 0, width: 1000, height: 1000 });

  // At 2x with max positive pan (+25%) and max negative pan (-25%), viewBox stays flush inside [0, 1000]
  const corner = cameraToViewBox({ zoom: 2, panX: 50, panY: -50 }, 1000);
  assert.equal(corner.width, 500);
  assert.equal(corner.height, 500);
  assert.equal(corner.x, 0);
  assert.equal(corner.y, 500);

  // Focusing Lemon keeps viewBox strictly within [0, 1000] and zoomed onto the right half
  const lemon = descriptorById.get('fruity__citrus-fruit__lemon')!;
  const lemonCam = computeSectorFocusCamera(lemon, flavorWheelDataset.wheelImage.center, 1000);
  const lemonVb = cameraToViewBox(lemonCam, 1000);
  assert.ok(lemonVb.x >= -0.001 && lemonVb.x + lemonVb.width <= 1000.001);
  assert.ok(lemonVb.y >= -0.001 && lemonVb.y + lemonVb.height <= 1000.001);
  assert.ok(lemonVb.x + lemonVb.width / 2 > 500, 'Lemon viewBox center should lie on the right half');
});

test('bilingual Persian/English helpers, English definition search, and editorial notes are complete', () => {
  assert.equal(formatLocaleDigits(21, 'fa'), '۲۱');
  assert.equal(formatLocaleDigits(21, 'en'), '21');

  assert.equal(getMatchStatusLabel('exact', 'en'), 'Exact match in WCR 2.0');
  assert.equal(getMatchStatusLabel('exact', 'fa'), 'تطبیق مستقیم با WCR 2.0');
  assert.equal(getRingLabel(1, 'en'), 'Inner ring (Primary category)');
  assert.equal(getRingLabel(3, 'fa'), 'حلقهٔ بیرونی (توصیفگر دقیق)');
  assert.equal(getReferenceTypeLabel('Aroma', 'en'), 'Aroma');
  assert.equal(getReferenceTypeLabel('Flavor', 'fa'), 'طعم (Flavor)');

  // English definition search finds Black Tea via its WCR 2.0 English definition
  const blackTeaMatches = searchDescriptors('oxidization');
  assert.ok(
    blackTeaMatches.some((d) => d.id === 'floral__black-tea'),
    'searching English definition keyword "oxidization" should find Black Tea'
  );

  // Ambiguous review entries carry English notes & candidate reasons alongside Persian
  const reviewItems = getDescriptorsByStatus('needs_review');
  for (const item of reviewItems) {
    assert.ok(item.reviewNoteEn && item.reviewNoteEn.length > 20, `${item.id} needs reviewNoteEn`);
    for (const cand of item.candidateWcrEntries ?? []) {
      assert.ok(cand.reasonEn && cand.reasonEn.length > 10, `${item.id} candidate needs reasonEn`);
    }
  }
});



