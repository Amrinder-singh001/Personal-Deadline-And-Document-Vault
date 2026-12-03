const documentService = require('../services/documentService');
const { requireFields } = require('../utils/validators');

async function index(req, res, next) {
  try {
    const documents = await documentService.listDocuments(req.user.id, req.query);
    res.json({ documents });
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    const document = await documentService.getDocumentById(Number(req.params.id), req.user.id);
    res.json({ document });
  } catch (err) {
    next(err);
  }
}

async function store(req, res, next) {
  try {
    requireFields(req.body, ['name', 'docType']);
    const document = await documentService.createDocument(req.user.id, req.body);
    res.status(201).json({ document });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    requireFields(req.body, ['name', 'docType']);
    const document = await documentService.updateDocument(Number(req.params.id), req.user.id, req.body);
    res.json({ document });
  } catch (err) {
    next(err);
  }
}

async function destroy(req, res, next) {
  try {
    const result = await documentService.deleteDocument(Number(req.params.id), req.user.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  index,
  show,
  store,
  update,
  destroy,
};
