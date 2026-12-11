// The "manager" EAS profile builds TRUTHFUL Manager (own package and name) from the same project; everything else uses app.json as is.
module.exports=({config})=>process.env.APP_VARIANT!=='manager'?config:{
  ...config,
  name:'TRUTHFUL Manager',
  ios:{...config.ios,bundleIdentifier:'com.truthfulclearance.manager'},
  android:{...config.android,package:'com.truthfulclearance.manager'},
};
