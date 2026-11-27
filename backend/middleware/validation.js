import { body, param, query, validationResult } from 'express-validator'
import { ApiError } from '../utils/http.js'

/** Accept arrays from JSON or newline/comma-separated text from forms. */
function listFromInput(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (value === undefined || value === null || value === '') return []
  return String(value)
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function passwordRules(chain) {
  return chain
    .isString()
    .withMessage('Password must be text.')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters.')
    .matches(/[A-Z]/)
    .withMessage('Password must include an uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must include a lowercase letter.')
    .matches(/[0-9]/)
    .withMessage('Password must include a number.')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must include a special character.')
}

function strongPassword(field) {
  return [passwordRules(body(field))]
}

const IMAGE_PATTERN = /^(https?:\/\/|\/uploads\/)/i

function imageList(field, required = false) {
  const chain = body(field).customSanitizer(listFromInput)
  if (!required) chain.optional({ values: 'falsy' })
  return chain
    .isArray()
    .withMessage('Provide a list of image URLs.')
    .custom((list) => list.length <= 20 && list.every((url) => IMAGE_PATTERN.test(url)))
    .withMessage('Each image must be an http(s) URL or an /uploads/ path (maximum 20 images).')
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Your name is required.')
    .bail()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail(),
  ...strongPassword('password'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone number must be 30 characters or fewer.'),
]

export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .bail()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
]

export const profileValidation = [
  body('name')
    .optional({ values: 'falsy' })
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty.')
    .bail()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters.'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 30 })
    .withMessage('Phone number must be 30 characters or fewer.'),
]

export const passwordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required.'),
  ...strongPassword('newPassword'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Please confirm your new password.')
    .bail()
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('New passwords do not match.'),
]

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

export const propertyQueryValidation = [
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('minPrice must be a number.'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('maxPrice must be a number.'),
  query('bedrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('bedrooms must be a whole number.'),
  query('bathrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('bathrooms must be a whole number.'),
  query('minSize').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('minSize must be a number.'),
  query('page').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('page must be 1 or greater.'),
  query('limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 500 }).withMessage('limit must be between 1 and 500.'),
  query('loadMore').optional({ values: 'falsy' }).isInt({ min: 1, max: 500 }).withMessage('loadMore must be between 1 and 500.'),
  query('sort')
    .optional({ values: 'falsy' })
    .isIn(['newest', 'price-asc', 'price-desc', 'featured'])
    .withMessage('sort must be newest, price-asc, price-desc or featured.'),
  query('listingType')
    .optional({ values: 'falsy' })
    .isIn(['all', 'buy', 'rent'])
    .withMessage('listingType must be all, buy or rent.'),
]

export const propertyCreateValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Property title is required.')
    .bail()
    .isLength({ min: 3, max: 160 })
    .withMessage('Title must be between 3 and 160 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required.')
    .bail()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Description must be between 10 and 5000 characters.'),
  body('price')
    .notEmpty()
    .withMessage('Price is required.')
    .bail()
    .isFloat({ min: 1 })
    .withMessage('Price must be greater than zero.')
    .toFloat(),
  body('currency')
    .optional({ values: 'falsy' })
    .matches(/^[A-Z]{3}$/)
    .withMessage('Currency must be a 3-letter code such as USD.')
    .toUpperCase(),
  body('listingType')
    .trim()
    .notEmpty()
    .withMessage('Choose a listing type.')
    .bail()
    .isIn(['buy', 'rent'])
    .withMessage('listingType must be buy or rent.'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Choose a property category.')
    .bail()
    .matches(/^[a-z0-9-]+$/)
    .withMessage('Invalid category slug.'),
  body('propertyType')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('propertyType must be 100 characters or fewer.'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required.')
    .bail()
    .isLength({ max: 255 })
    .withMessage('Address must be 255 characters or fewer.'),
  body('city')
    .trim()
    .notEmpty()
    .withMessage('City is required.')
    .bail()
    .isLength({ max: 100 })
    .withMessage('City must be 100 characters or fewer.'),
  body('country')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Country must be 100 characters or fewer.'),
  body('state')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('State must be 100 characters or fewer.'),
  body('bedrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Bedrooms must be 0 or more.').toInt(),
  body('bathrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Bathrooms must be 0 or more.').toInt(),
  body('size').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Size must be 0 or more.').toFloat(),
  body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Latitude is out of range.').toFloat(),
  body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Longitude is out of range.').toFloat(),
  body('agentId').optional({ values: 'falsy' }).trim().notEmpty().withMessage('agentId cannot be empty.'),
  imageList('images'),
  body('amenities')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Amenities must be a list.')
    .custom((list) => list.length <= 30 && list.every((item) => item.length <= 100))
    .withMessage('Maximum 30 amenities, each up to 100 characters.'),
  body('features')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Features must be a list.')
    .custom((list) => list.length <= 30 && list.every((item) => item.length <= 200))
    .withMessage('Maximum 30 features, each up to 200 characters.'),
  body('panoramas')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Panoramas must be a list.')
    .custom((list) => list.length <= 10 && list.every((url) => IMAGE_PATTERN.test(url)))
    .withMessage('Each panorama must be an http(s) URL or an /uploads/ path (maximum 10).'),
]

export const propertyUpdateValidation = [
  body('title').optional({ values: 'falsy' }).trim().isLength({ min: 3, max: 160 }).withMessage('Title must be between 3 and 160 characters.'),
  body('description').optional({ values: 'falsy' }).trim().isLength({ min: 10, max: 5000 }).withMessage('Description must be between 10 and 5000 characters.'),
  body('price').optional({ values: 'falsy' }).isFloat({ min: 1 }).withMessage('Price must be greater than zero.').toFloat(),
  body('currency').optional({ values: 'falsy' }).matches(/^[A-Z]{3}$/).withMessage('Currency must be a 3-letter code.').toUpperCase(),
  body('listingType').optional({ values: 'falsy' }).isIn(['buy', 'rent']).withMessage('listingType must be buy or rent.'),
  body('category').optional({ values: 'falsy' }).trim().matches(/^[a-z0-9-]+$/).withMessage('Invalid category slug.'),
  body('propertyType').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('propertyType is too long.'),
  body('address').optional({ values: 'falsy' }).trim().isLength({ max: 255 }).withMessage('Address is too long.'),
  body('city').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('City is too long.'),
  body('country').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Country is too long.'),
  body('state').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('State is too long.'),
  body('bedrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Bedrooms must be 0 or more.').toInt(),
  body('bathrooms').optional({ values: 'falsy' }).isInt({ min: 0 }).withMessage('Bathrooms must be 0 or more.').toInt(),
  body('size').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Size must be 0 or more.').toFloat(),
  body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Latitude is out of range.').toFloat(),
  body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Longitude is out of range.').toFloat(),
  body('verified').optional({ values: 'falsy' }).isBoolean().withMessage('verified must be true or false.').toBoolean(),
  body('agentId').optional({ values: 'falsy' }).trim().notEmpty().withMessage('agentId cannot be empty.'),
  imageList('images'),
  body('amenities')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Amenities must be a list.')
    .custom((list) => list.length <= 30 && list.every((item) => item.length <= 100))
    .withMessage('Maximum 30 amenities, each up to 100 characters.'),
  body('features')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Features must be a list.')
    .custom((list) => list.length <= 30 && list.every((item) => item.length <= 200))
    .withMessage('Maximum 30 features, each up to 200 characters.'),
  body('panoramas')
    .customSanitizer(listFromInput)
    .optional({ values: 'falsy' })
    .isArray()
    .withMessage('Panoramas must be a list.')
    .custom((list) => list.length <= 10 && list.every((url) => IMAGE_PATTERN.test(url)))
    .withMessage('Each panorama must be an http(s) URL or an /uploads/ path (maximum 10).'),
]

export const approvalValidation = [
  body('decision').isIn(['approve', 'reject']).withMessage('decision must be approve or reject.'),
  body('reason')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason must be 500 characters or fewer.'),
]

export const featuredValidation = [
  body('featured').isBoolean().withMessage('featured must be true or false.').toBoolean(),
]

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export const agentCreateValidation = [
  body('name').trim().notEmpty().withMessage('Agent name is required.').bail().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  passwordRules(body('password').optional({ values: 'falsy' })),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Title is too long.'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Location is too long.'),
  body('experience').optional({ values: 'falsy' }).isInt({ min: 0, max: 60 }).withMessage('Experience must be 0-60 years.').toInt(),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 30 }).withMessage('Phone number is too long.'),
  body('bio').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Bio must be 1000 characters or fewer.'),
  body('image').optional({ values: 'falsy' }).custom((value) => IMAGE_PATTERN.test(String(value))).withMessage('Image must be an http(s) URL or an /uploads/ path.'),
]

export const agentUpdateValidation = [
  body('name').optional({ values: 'falsy' }).trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Title is too long.'),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Location is too long.'),
  body('experience').optional({ values: 'falsy' }).isInt({ min: 0, max: 60 }).withMessage('Experience must be 0-60 years.').toInt(),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 30 }).withMessage('Phone number is too long.'),
  body('bio').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Bio must be 1000 characters or fewer.'),
  body('image').optional({ values: 'falsy' }).custom((value) => IMAGE_PATTERN.test(String(value))).withMessage('Image must be an http(s) URL or an /uploads/ path.'),
]

// ---------------------------------------------------------------------------
// Enquiries, viewings, admin
// ---------------------------------------------------------------------------

export const inquiryValidation = [
  body('propertyId').trim().notEmpty().withMessage('propertyId is required.'),
  body('agentId').optional({ values: 'falsy' }).trim().notEmpty().withMessage('agentId cannot be empty.'),
  body('name').trim().notEmpty().withMessage('Your name is required.').bail().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').trim().notEmpty().withMessage('Email address is required.').bail().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('subject').optional({ values: 'falsy' }).trim().isLength({ max: 160 }).withMessage('Subject is too long.'),
  body('message').trim().notEmpty().withMessage('Message is required.').bail().isLength({ min: 10, max: 2000 }).withMessage('Message must be between 10 and 2000 characters.'),
]

export const appointmentValidation = [
  body('propertyId').trim().notEmpty().withMessage('propertyId is required.'),
  body('agentId').optional({ values: 'falsy' }).trim().notEmpty().withMessage('agentId cannot be empty.'),
  body('name').trim().notEmpty().withMessage('Your name is required.').bail().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').trim().notEmpty().withMessage('Email address is required.').bail().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 30 }).withMessage('Phone number is too long.'),
  body('date')
    .trim()
    .notEmpty()
    .withMessage('Choose a viewing date.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Use YYYY-MM-DD for the viewing date.')
    .bail()
    .custom((value) => {
      const selected = new Date(`${value}T00:00:00Z`)
      const today = new Date()
      today.setUTCHours(0, 0, 0, 0)
      return !Number.isNaN(selected.getTime()) && selected.getTime() >= today.getTime()
    })
    .withMessage('Choose today or a future date.'),
  body('time')
    .trim()
    .notEmpty()
    .withMessage('Choose a viewing time.')
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Use 24-hour HH:mm format for the viewing time.'),
  body('message').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Message must be 1000 characters or fewer.'),
]

export const statusValidation = [
  body('status').trim().notEmpty().withMessage('status is required.'),
]

export const adminRoleValidation = [
  body('role').isIn(['user', 'agent', 'admin']).withMessage('role must be user, agent or admin.'),
]

export const idParamValidation = [
  param('id').trim().notEmpty().withMessage('A record ID is required.'),
  param('propertyId').trim().notEmpty().withMessage('A property ID is required.'),
]

/** Translate express-validator results into the shared 400 error envelope. */
export function validate(req, res, next) {
  const result = validationResult(req)
  if (result.isEmpty()) return next()

  const details = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path ?? error.param,
    message: error.msg,
  }))
  return next(new ApiError(400, 'Please check the highlighted fields and try again.', details))
}
