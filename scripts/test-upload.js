require('dotenv').config()
const cloudinary = require('cloudinary').v2

console.log('Testing Cloudinary Connection...')
console.log('Cloud Name:', process.env.CLOUDINARY_CLOUD_NAME)
console.log('API Key:', process.env.CLOUDINARY_API_KEY)
console.log('API Secret (first 5 chars):', process.env.CLOUDINARY_API_SECRET?.substring(0, 5))

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
})

const base64Image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

cloudinary.uploader.upload(base64Image, { public_id: 'test_upload_base64' }, (error, result) => {
    if (error) {
        console.error('❌ Upload Failed:', error)
    } else {
        console.log('✅ Upload Successful!', result.secure_url)
    }
})
