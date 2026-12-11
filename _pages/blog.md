---
layout: default
permalink: /blog/
title: 学习笔记
nav: true
nav_order: 2
pagination:
  enabled: true
  collection: posts
  permalink: /page/:num/
  per_page: 8
  sort_field: date
  sort_reverse: true
  trail:
    before: 1
    after: 3
---

<div class="post">
  <div class="header-bar">
    <h1>{{ site.blog_name }}</h1>
    <h2>{{ site.blog_description }}</h2>
  </div>

{% assign postlist = paginator.posts %}
  <ul class="post-list">
    {% for post in postlist %}
      <li>
        <h3><a class="post-title" href="{{ post.url | relative_url }}">{{ post.title }}</a></h3>
        <p>{{ post.excerpt }}</p>
        <p class="post-meta">{{ post.date | date: '%Y年%m月%d日' }}</p>
      </li>
    {% endfor %}
  </ul>
</div>
