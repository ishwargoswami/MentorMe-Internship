const Service = require('../userService');
const { catchAsync, AppError, NotFoundError, AuthorizationError } = require('../middleware/errorHandler');
const { dbLogger } = require('../utils/logger');

// Create new service (mentors only)
const createService = catchAsync(async (req, res, next) => {
    const serviceData = {
        ...req.validatedData,
        mentor: req.user._id
    };

    const service = new Service(serviceData);
    await service.save();

    dbLogger.query('CREATE', 'Service', serviceData, service);

    res.status(201).json({
        status: 'success',
        message: 'Service created successfully',
        data: { service }
    });
});

// Get all services with filtering and pagination
const getAllServices = catchAsync(async (req, res, next) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter query
    const filter = {};
    if (req.query.domain) {
        filter.domain = new RegExp(req.query.domain, 'i');
    }
    if (req.query.minAmount) {
        filter.amount = { $gte: parseInt(req.query.minAmount) };
    }
    if (req.query.maxAmount) {
        filter.amount = { ...filter.amount, $lte: parseInt(req.query.maxAmount) };
    }
    if (req.query.maxDuration) {
        filter.duration = { $lte: parseInt(req.query.maxDuration) };
    }

    // Build sort query
    let sort = { createdAt: -1 };
    if (req.query.sortBy) {
        const sortBy = req.query.sortBy;
        const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
        sort = { [sortBy]: sortOrder };
    }

    const services = await Service.find(filter)
        .populate('mentor', 'username email')
        .sort(sort)
        .skip(skip)
        .limit(limit);

    const total = await Service.countDocuments(filter);

    res.status(200).json({
        status: 'success',
        results: services.length,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        },
        data: services
    });
});

// Get service by ID
const getServiceById = catchAsync(async (req, res, next) => {
    const service = await Service.findById(req.params.id)
        .populate('mentor', 'username email');

    if (!service) {
        throw new NotFoundError('Service not found');
    }

    res.status(200).json({
        status: 'success',
        data: { service }
    });
});

// Update service
const updateService = catchAsync(async (req, res, next) => {
    const service = await Service.findById(req.params.id);

    if (!service) {
        throw new NotFoundError('Service not found');
    }

    // Check if user owns the service or is admin
    if (service.mentor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new AuthorizationError('You can only update your own services');
    }

    const updatedService = await Service.findByIdAndUpdate(
        req.params.id,
        req.validatedData,
        { new: true, runValidators: true }
    ).populate('mentor', 'username email');

    dbLogger.query('UPDATE', 'Service', { id: req.params.id }, updatedService);

    res.status(200).json({
        status: 'success',
        message: 'Service updated successfully',
        data: { service: updatedService }
    });
});

// Delete service
const deleteService = catchAsync(async (req, res, next) => {
    const service = await Service.findById(req.params.id);

    if (!service) {
        throw new NotFoundError('Service not found');
    }

    // Check if user owns the service or is admin
    if (service.mentor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        throw new AuthorizationError('You can only delete your own services');
    }

    await Service.findByIdAndDelete(req.params.id);

    dbLogger.query('DELETE', 'Service', { id: req.params.id }, null);

    res.status(200).json({
        status: 'success',
        message: 'Service deleted successfully'
    });
});

// Get services by mentor
const getServicesByMentor = catchAsync(async (req, res, next) => {
    const { mentorId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const services = await Service.find({ mentor: mentorId })
        .populate('mentor', 'username email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

    const total = await Service.countDocuments({ mentor: mentorId });

    res.status(200).json({
        status: 'success',
        results: services.length,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        },
        data: services
    });
});

module.exports = {
    createService,
    getAllServices,
    getServiceById,
    updateService,
    deleteService,
    getServicesByMentor
};
