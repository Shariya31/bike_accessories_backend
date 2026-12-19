import mongoose, { isValidObjectId } from "mongoose";
import { TryCatch } from "../middlewares/error.js";
import ErrorHandler from "../utils/utility-class.js";
import { zSchema } from "../validations/zodSchema.js";
import { formatZodError } from "../utils/helper.js";
import UserModel from "../models/Users.js";
import CategoryModel from "../models/Category.js";
import ProductModel from "../models/Product.js";

export const getCounts = TryCatch(async (req, res, next) => {
    const [category, product, customer] = await Promise.all([
        CategoryModel.countDocuments({deletedAt:null}),
        ProductModel.countDocuments({deletedAt: null}),
        UserModel.countDocuments({deletedAt: null}),
    ])
   
    res.status(200).json({
        success: true,
        message: 'Dashboard count fetched successfully',
        data: {category, product, customer},
    })
})