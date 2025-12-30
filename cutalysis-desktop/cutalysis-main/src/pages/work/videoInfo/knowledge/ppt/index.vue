<template>
    <div class="flex w-full h-full overflow-hidden">
        <vue-office-pptx
            v-if="pptx"
            :src="pptx"
            class="w-full"
        />
        <Loading lid="ppt"/>
    </div>
</template>

<script setup lang="ts">
import useCourseware from '../../composables/useCourseware'
import Loading from '@/views/Loading.vue'
import VueOfficePptx from '@vue-office/pptx'

const { pptx } = useCourseware()
</script>

<style>
.pptx-preview-wrapper {
    width: 100% !important;
    background-color: var(--color-gray-900) !important;
}
</style> 