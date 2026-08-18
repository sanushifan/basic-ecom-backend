const docRoute = (handler, meta) => {
  handler._doc = meta;
  return handler;
};

export default docRoute;
