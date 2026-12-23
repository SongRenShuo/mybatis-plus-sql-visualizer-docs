---
title: Feedback Pool
description: "Feature requests for MyBatis SQL Visualizer: browse proposals by area, vote to prioritize, follow progress, or file via GitHub Issues and the WeChat group."
layout: page
sidebar: false
---

<h1 style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Feedback Pool</h1>

<script setup>
import FeedbackPage from '@theme/components/feedback/FeedbackPage.vue'
</script>

<FeedbackPage api-base="/api/v1" />