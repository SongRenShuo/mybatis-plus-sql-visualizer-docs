---
title: 需求反馈池
description: "MyBatis SQL Visualizer 的需求反馈池：按功能方向浏览已有提议、投票排序、跟踪处理进度，也可以走 GitHub Issues 或微信交流群直接反馈。插件能做什么、明确不做什么，以及每条提议的采纳理由，都在这里公开讨论。"
layout: page
sidebar: false
---

<h1 style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">需求反馈池</h1>

<script setup>
import FeedbackPage from '@theme/components/feedback/FeedbackPage.vue'
</script>

<FeedbackPage api-base="/api/v1" />