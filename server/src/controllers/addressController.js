import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Every query is scoped to req.user so one customer can never read or change another's addresses.
const mine = (req, id) => Address.findOne({ _id: id, user: req.user._id });

const clearDefaults = (userId, exceptId) =>
  Address.updateMany({ user: userId, ...(exceptId && { _id: { $ne: exceptId } }) }, { isDefault: false });

export const listAddresses = asyncHandler(async (req, res) => {
  const items = await Address.find({ user: req.user._id }).sort('-isDefault -createdAt').lean();
  res.json({ items });
});

export const createAddress = asyncHandler(async (req, res) => {
  const first = !(await Address.exists({ user: req.user._id }));
  const address = await Address.create({ ...req.body, user: req.user._id, isDefault: first || req.body.isDefault });
  if (address.isDefault) await clearDefaults(req.user._id, address._id);
  res.status(201).json({ address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await mine(req, req.params.id);
  if (!address) throw new ApiError(404, 'Address not found');
  address.set(req.body);
  await address.save();
  if (address.isDefault) await clearDefaults(req.user._id, address._id);
  res.json({ address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await mine(req, req.params.id);
  if (!address) throw new ApiError(404, 'Address not found');
  await address.deleteOne();
  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id });
    if (next) await Address.updateOne({ _id: next._id }, { isDefault: true });
  }
  res.json({ message: 'Address deleted' });
});
