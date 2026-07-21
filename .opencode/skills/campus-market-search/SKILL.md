---
name: campus-market-search
description: Use when the user wants to search or browse products on the campus second-hand marketplace. Trigger keywords: 搜索、找、有没有、二手、商品、东西在卖. Also use when asking what items are available for sale.
---

# 校园二手商品搜索

## 触发条件
- 用户想搜索/查找校园二手商品
- 用户提到"搜索"、"找"、"有没有" + 商品名

## 调用方式
GET http://localhost:7001/api/products?keyword={keyword}&category={category}&page={page}&pageSize={pageSize}

## 参数
- keyword: 搜索关键词（必填）
- category: 分类筛选（可选），可选值：书籍、电子、生活、服饰、运动、其他
- page: 页码（默认 1）
- pageSize: 每页条数（默认 20）

## 返回解读
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "title": "二手书",
        "price": 20,
        "images": ["/uploads/abc.jpg"],
        "category": "书籍",
        "status": "active"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  },
  "requestId": "req-xxxx"
}
```

## 限制
- 只读接口，不修改数据
- 不返回用户敏感信息