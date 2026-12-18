import mongoose, { isValidObjectId } from "mongoose";
import { TryCatch } from "../middlewares/error.js";
import ErrorHandler from "../utils/utility-class.js";
import { zSchema } from "../validations/zodSchema.js";
import { formatZodError } from "../utils/helper.js";
import ReviewModel from '../models/Review.js'

export const getAllReviews = TryCatch(async (req, res, next) => {

    const query = req.query
    const start = parseInt(query.start || 0, 10)
    const size = parseInt(query.size || 10, 10);
    const filters = JSON.parse(query.filters || '[]');
    const globalFilter = query.globalFilter || "";
    const sorting = JSON.parse(query.sorting || '[]');
    const deleteType = query.deleteType

    // Build Match query
    let matchQuery = {}
    if (!['SD', 'PD'].includes(deleteType)) {
        return next(new ErrorHandler('Invalid deleteType', 400))
    }
    if (deleteType === 'SD') {
        matchQuery = { deletedAt: null }
    } else if (deleteType === 'PD') {
        matchQuery = { deletedAt: { $ne: null } }
    }

    // Global Search
    if (globalFilter) {
        matchQuery["$or"] = [
            { "productData.name": { $regex: globalFilter, $options: 'i', } },
            { "userData.name": { $regex: globalFilter, $options: 'i', } },
            { title: { $regex: globalFilter, $options: 'i', } },
            { review: { $regex: globalFilter, $options: 'i', } },            
        ]
    }

    // Column Filteration

    filters.forEach(filter => {
        if(filter.id === 'product'){
            matchQuery[productData.name] = { $regex: filter.value, $options: 'i' }
        }else if(filter.id === 'user'){
            matchQuery[userData.name] = { $regex: filter.value, $options: 'i' }
        }
        else{
            matchQuery[filter.id] = { $regex: filter.value, $options: 'i' }
        }
    })

    //Sorting

    let sortQuery = {}
    sorting.forEach(sort => {
        sortQuery[sort.id] = sort.desc ? -1 : 1
    });

    // Aggregation pipeline

    const aggregatePipeline = [
        {
            $lookup: {
                from: 'products',
                localField: 'product',
                foreignField: '_id',
                as: 'productData'
            }
        }, 
        {
            $unwind: {path: '$productData', preserveNullAndEmptyArrays: true}
        },
        {
            $lookup: {
                from: 'users',
                localField: 'user',
                foreignField: '_id',
                as: 'userData'
            }
        }, 
        {
            $unwind: {path: '$userData', preserveNullAndEmptyArrays: true}
        },
        { $match: matchQuery },
        { $sort: Object.keys(sortQuery).length ? sortQuery : { createdAt: -1 } },
        { $skip: start },
        { $limit: size },
        {
            $project: {
                _id: 1,
                product: '$productData.name',
                user: '$userData.name',
                rating: 1,
                review: 1,
                title: 1,
                createdAt: 1,
                updatedAt: 1,
                deletedAt: 1
            }
        }
    ]

    // Execute query

    const getReviews = await ReviewModel.aggregate(aggregatePipeline)

    // Get total row count
    const totalRowCount = await ReviewModel.countDocuments(matchQuery)
    res.status(200).json({
        success: true,
        message: 'Reviews fetched successfully',
        data: getReviews,
        meta: { totalRowCount }
    })
})

export const deleteReview = TryCatch(async (req, res, next) => {
    const { payload } = req.body;

    const ids = payload.ids || []
    const deleteType = payload.deleteType

    if (!Array.isArray(ids) || ids.length === 0) {
        return next(new ErrorHandler('Invalid Or Empty id list', 400))
    }

    const coupon = await ReviewModel.find({ _id: { $in: ids } }).lean()

    if (!coupon.length) {
        return next(new ErrorHandler('No Review Found', 404))
    }

    if (deleteType !== 'PD') {
        return next(new ErrorHandler('Invalid Delete Operation Deletetype should be PD', 400))
    }

    await ReviewModel.deleteMany({ _id: { $in: ids } })


    res.status(200).json({
        success: true,
        message: 'Review deleted successfully'
    })
})

export const updateReviewsStatus = TryCatch(async (req, res, next) => {

    const { payload } = req.body;

    const ids = payload?.ids || req.body.ids || [];
    const deleteType = payload?.deleteType || req.body.deleteType;

    if (!Array.isArray(ids) || ids.length === 0) {
        return next(new ErrorHandler('Invalid Or Empty id list', 400))
    }

    const reviews = await ReviewModel.find({ _id: { $in: ids } }).lean()

    if (!reviews.length) {
        return next(new ErrorHandler('No Review Found', 404))
    }

    if (!['SD', 'RSD'].includes(deleteType)) {
        return next(new ErrorHandler('Invalid Delete Operation Deletetype should be SD or RSD', 400))
    }

    if (deleteType === 'SD') {
        await ReviewModel.updateMany({ _id: { $in: ids } }, { $set: { deletedAt: new Date().toISOString() } });
    } else {
        await ReviewModel.updateMany({ _id: { $in: ids } }, { $set: { deletedAt: null } });
    }

    res.status(200).json({
        success: true,
        message: 'Review status updated successfully'
    })
})

export const exportReview = TryCatch(async (req, res, next) => {

    const filter = {
        deletedAt: null
    }

    const getReviews = await ReviewModel.find(filter).sort({ createdAt: -1 }).lean()
    if (!getReviews) {
        throw next(new ErrorHandler('Review Not Found', 404))
    }
    res.status(200).json({
        success: true,
        message: 'Reviews Exported',
        data: getReviews
    })
})