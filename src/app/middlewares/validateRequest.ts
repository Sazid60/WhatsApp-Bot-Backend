/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextFunction, Request, Response } from "express";
import { ZodObject, ZodTypeAny } from "zod";
import httpStatus from "http-status-codes";
import AppError from "../errorHelpers/AppError";

export const validateRequest =
  (zodSchema: ZodObject<any> | ZodTypeAny) =>
    async (req: Request, _res: Response, next: NextFunction) => {
      try {

        if (req.body.data && typeof req.body.data === "string") {
          req.body = JSON.parse(req.body.data);
        }


        if (req.body.documents && typeof req.body.documents === "string") {
          req.body.documents = JSON.parse(req.body.documents);
        }


        req.body = await zodSchema.parseAsync(req.body);

        next();
      } catch (error: unknown) {
        if (error instanceof SyntaxError) {
          return next(new AppError(httpStatus.BAD_REQUEST, "Invalid JSON payload format"));
        }

        next(error);
      }
    };
