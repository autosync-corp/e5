<script setup lang="ts">
import { WHEELS_COMING_SOON } from "@/pages/gallery/constants/CorvetteGalleryData.ts";
import VehicleCard from "@/pages/gallery/components/_VehicleCard.vue";
import VehicleDetailedCard from "@/pages/gallery/components/_VehicleDetailedCard.vue";
import YearMakeModelSelector from "@/pages/gallery/components/_YearMakeModelSelector.vue";
import GalleryPageStyleSelector from "@/pages/gallery/components/_GalleryPageStyleSelector.vue";
import { ref, computed, onMounted } from "vue";
import { GALLERY_DETAIL_ROUTE } from "@/core/constants/Routes.ts";
import { useWheelApi } from "@/core/composables/useWheelApi";
import { sortGalleryItems } from "@/pages/gallery/utils/sortGallery.ts";
import { C6_SECTION_ANCHOR, C6_SECTION_LABEL, partitionC6GalleryItems } from "@/pages/gallery/utils/c6Gallery.ts";
import type { GalleryListing } from "@/pages/gallery/constants/CorvetteGalleryData.ts";

const props = defineProps<{ items: GalleryListing[] }>();

const detailedGallery = ref<boolean>(false);
const filters = ref<{ model: string; trim: string; year: string }>({
  model: "",
  trim: "",
  year: "",
});

// Read URL parameters and set initial filters
onMounted(() => {
  const ssr = document.getElementById('gallery-ssr');
  ssr?.setAttribute('hidden', '');
  ssr?.querySelector(`#${C6_SECTION_ANCHOR}`)?.removeAttribute('id');

  const urlParams = new URLSearchParams(window.location.search);
  const generation = urlParams.get('generation');
  const trim = urlParams.get('trim');
  const year = urlParams.get('year');

  if (generation) {
    filters.value.model = generation.toUpperCase();
  }
  if (trim) {
    filters.value.trim = trim;
  }
  if (year) {
    filters.value.year = year;
  }

  resolvePendingWheels();

  if (window.location.hash === `#${C6_SECTION_ANCHOR}`) {
    document.getElementById(C6_SECTION_ANCHOR)?.scrollIntoView();
  }
});

/*
 * Entries can be published before their wheels reach the catalog: they carry
 * part numbers but no style/finish, and read "Coming Soon". The API answers
 * 200 with an empty list until those wheels launch, at which point this one
 * batched lookup fills the cards in with no data edit. Skipped entirely when
 * nothing is pending, which is the normal case.
 */
const { wheelData, fetchWheelData } = useWheelApi();

const pendingWheelEntries = computed(() =>
  props.items.filter(item => !item.wheelStyle && (item.partF || item.wheelPartR))
);

async function resolvePendingWheels() {
  const partNumbers = pendingWheelEntries.value
    .flatMap(item => [item.partF, item.wheelPartR])
    .filter((pn): pn is string => !!pn);

  if (partNumbers.length > 0) {
    await fetchWheelData(Array.from(new Set(partNumbers)));
  }
}

// Style/finish resolved from the API for an entry whose gallery data has none
const resolvedWheel = (item: GalleryListing) => {
  if (item.wheelStyle || wheelData.value.length === 0) return null;
  const wheel = wheelData.value.find(w => w.Pn === item.partF || w.Pn === item.wheelPartR);
  if (!wheel) return null;
  const finish = [wheel.Finish, wheel.Color, wheel.Accent].filter(Boolean).join(' ');
  return { style: wheel.Model || null, finish: finish || null };
};

// Handle filter changes from YearMakeModelSelector
const handleFilter = (newFilters: { model: string; trim: string; year: string }) => {
  filters.value = newFilters;
};

// Dynamic H1 based on active filters
const pageHeading = computed(() => {
  const parts = [];

  if (filters.value.model) {
    parts.push(filters.value.model);
  }

  if (filters.value.trim) {
    parts.push(filters.value.trim.toUpperCase());
  }

  if (parts.length > 0) {
    return `${parts.join(' ')} CORVETTE GALLERY`;
  }

  return 'VEHICLE GALLERY';
});

// Map CSV data to component format
const mapVehicleData = (item: GalleryListing, index: number) => {
  const resolved = resolvedWheel(item);
  const sizing = item.wheelSizeF && item.wheelSizeRear
    ? `${item.wheelSizeF} / ${item.wheelSizeRear}`
    : item.wheelSizeF || item.wheelSizeRear || WHEELS_COMING_SOON;

  return {
    id: item.galleryId || `vehicle-${index}`,
    vehicleId: item.galleryId || `vehicle-${index}`,
    image: item.image,
    logo: '/assets/images/form-forged-logo-black.png',
    year: item.year || 'N/A',
    model: item.submodel || 'N/A',
    trim: item.trim || 'N/A',
    title: item.vehicleTitle || item.trim || 'N/A',
    style: item.wheelStyle || resolved?.style || WHEELS_COMING_SOON,
    finish: item.wheelFinish || resolved?.finish || WHEELS_COMING_SOON,
    // Blank, not "coming soon" — half the gallery has no tire model recorded
    // and those tires aren't pending, the data just was never captured.
    tires: item.tireModel || '',
    sizing,
    link: `${GALLERY_DETAIL_ROUTE}/${item.galleryId || index}`,
  };
};

const filteredItems = computed(() => {
  let filtered = props.items;

  if (filters.value.model) {
    filtered = filtered.filter(item => item.submodel === filters.value.model);
  }

  if (filters.value.trim) {
    filtered = filtered.filter(item => item.trim === filters.value.trim);
  }

  if (filters.value.year) {
    filtered = filtered.filter(item => item.year === filters.value.year);
  }

  return sortGalleryItems(filtered);
});

const partitionedVehicles = computed(() => {
  const { main, c6 } = partitionC6GalleryItems(filteredItems.value);
  return {
    main: main.map(mapVehicleData),
    c6: c6.map(mapVehicleData),
  };
});

const mainVehicles = computed(() => partitionedVehicles.value.main);
const c6Vehicles = computed(() => partitionedVehicles.value.c6);
</script>
<template>
  <!-- Gallery Header -->
  <section class="w-full bg-white pt-16 pb-8">
    <div class="container-e5">
      <img
        src="/assets/images/gallery-logo.png"
        alt="Gallery"
        class="h-[50px] md:h-[60px] lg:h-[70px] mb-4 object-contain"
      />
      <h1 class="text-3xl md:text-4xl lg:text-5xl font-franklin-heavy text-black mb-6">
        {{ pageHeading }}
      </h1>
      <p class="text-[18px] md:text-[20px] font-excon-light text-black/70 leading-[30px] max-w-[800px]">
        Our builds are in the wild. See them for yourself, envision yours.
      </p>
    </div>
  </section>

  <YearMakeModelSelector :items="items" @filter="handleFilter" />

  <GalleryPageStyleSelector :detailedView="detailedGallery" @detailed-view="detailedGallery = $event" />

  <!-- Gallery Grid -->
  <section v-if="mainVehicles.length" class="container-e5 pt-8 pb-8">
    <div v-if="detailedGallery" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <VehicleDetailedCard
          v-for="vehicle in mainVehicles"
          :key="vehicle.id"
          :vehicle-id="vehicle.vehicleId"
          :image="vehicle.image"
          :logo="vehicle.logo"
          :style="vehicle.style"
          :year="vehicle.year"
          :title="vehicle.title"
          :finish="vehicle.finish"
          :tires="vehicle.tires"
          :sizing="vehicle.sizing"
          :link="vehicle.link"
      />
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <VehicleCard
          v-for="vehicle in mainVehicles"
          :key="vehicle.id"
          class="cursor-pointer"
          :image="vehicle.image"
          :year="vehicle.year"
          :title="vehicle.title"
          :style="vehicle.style"
          :finish="vehicle.finish"
          :link="vehicle.link"
      />
    </div>
  </section>

  <section v-if="c6Vehicles.length" :id="C6_SECTION_ANCHOR" class="container-e5 pt-8 pb-16">
    <h2 class="text-2xl md:text-3xl lg:text-4xl font-franklin-heavy text-black mb-6">
      {{ C6_SECTION_LABEL }}
    </h2>
    <div v-if="detailedGallery" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <VehicleDetailedCard
          v-for="vehicle in c6Vehicles"
          :key="vehicle.id"
          :vehicle-id="vehicle.vehicleId"
          :image="vehicle.image"
          :logo="vehicle.logo"
          :style="vehicle.style"
          :year="vehicle.year"
          :title="vehicle.title"
          :finish="vehicle.finish"
          :tires="vehicle.tires"
          :sizing="vehicle.sizing"
          :link="vehicle.link"
      />
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <VehicleCard
          v-for="vehicle in c6Vehicles"
          :key="vehicle.id"
          class="cursor-pointer"
          :image="vehicle.image"
          :year="vehicle.year"
          :title="vehicle.title"
          :style="vehicle.style"
          :finish="vehicle.finish"
          :link="vehicle.link"
      />
    </div>
  </section>
</template>