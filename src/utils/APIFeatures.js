const RESERVED = ['page', 'limit', 'sort', 'keyword', 'fields']

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export default class ApiFeatures {
  constructor(mongooseQuery, queryString = {}, searchableFields = []) {
    this.mongooseQuery = mongooseQuery
    this.queryString = queryString
    this.searchableFields = searchableFields
    this.filterObj = {}
    this.page = 1
    this.limit = 0
  }

  filter() {
    const raw = { ...this.queryString }
    RESERVED.forEach((key) => delete raw[key])
    const parsed = JSON.parse(
      JSON.stringify(raw).replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`)
    )
    this.filterObj = parsed
    this.mongooseQuery = this.mongooseQuery.find(parsed)
    return this
  }

  search() {
    const keyword = this.queryString.keyword
    if (!keyword || !this.searchableFields.length) return this
    const rx = new RegExp(escapeRegex(keyword), 'i')
    const searchObj = { $or: this.searchableFields.map((field) => ({ [field]: rx })) }
    this.filterObj = { ...this.filterObj, ...searchObj }
    this.mongooseQuery = this.mongooseQuery.find(searchObj)
    return this
  }

  sort() {
    if (this.queryString.sort) {
      this.mongooseQuery = this.mongooseQuery.sort(String(this.queryString.sort).split(',').join(' '))
    } else {
      this.mongooseQuery = this.mongooseQuery.sort('-createdAt')
    }
    return this
  }

  fields() {
    if (this.queryString.fields) {
      this.mongooseQuery = this.mongooseQuery.select(String(this.queryString.fields).split(',').join(' '))
    }
    return this
  }

  pagination() {
    const page = Math.max(1, parseInt(this.queryString.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(this.queryString.limit, 10) || 20))
    this.page = page
    this.limit = limit
    this.mongooseQuery = this.mongooseQuery.skip((page - 1) * limit).limit(limit)
    return this
  }

  async meta() {
    const total = await this.mongooseQuery.model.countDocuments(this.filterObj)
    return {
      page: this.page,
      limit: this.limit,
      total,
      pages: this.limit ? Math.ceil(total / this.limit) : 1,
    }
  }
}
