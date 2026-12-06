import multer from 'multer'
import fs from 'node:fs'
import path from 'node:path'
import AppError from '../services/AppError.js'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const storage = (folderName) =>
  multer.diskStorage({
    destination(req, file, cb) {
      const dir = path.join('uploads', folderName)
      try {
        // multer does not create the folder; without this the first upload fails.
        fs.mkdirSync(dir, { recursive: true })
        cb(null, dir)
      } catch (err) {
        cb(err)
      }
    },
    filename(req, file, cb) {
      const safe = file.originalname.replace(/[^\w.-]+/g, '-').slice(-60)
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safe}`)
    },
  })

const options = (folderName) =>
  multer({
    storage: storage(folderName),
    limits: { fileSize: MAX_FILE_SIZE, files: 10 },
    fileFilter(req, file, cb) {
      if (file.mimetype.startsWith('image')) return cb(null, true)
      cb(new AppError('Only image uploads are allowed', 400), false)
    },
  })

export const uploadSingleFile = (folderName, fieldName) => options(folderName).single(fieldName)

export const uploadMixFiles = (folderName, arrayFields) => options(folderName).fields(arrayFields)
