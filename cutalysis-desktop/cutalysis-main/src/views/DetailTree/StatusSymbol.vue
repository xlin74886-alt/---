<script lang="ts" setup>
import type { DetailStatus } from '@/models/core/DTO/VideoServiceDTO';


const props = defineProps<{
    status: DetailStatus
}>()
</script>
<template>
    <img v-if="status === 'pending'" src="@/assets/icons/pending.svg" class="w-4 h-4">
    <img v-else-if="status === 'processing'" src="@/assets/icons/processing.svg" class="w-4 h-4">
    <img v-else src="@/assets/icons/completed.svg" class="w-4 h-4">
</template>