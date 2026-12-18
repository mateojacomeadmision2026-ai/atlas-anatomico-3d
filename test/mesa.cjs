const {chromium}=require('playwright');
const launch=chromium.launch.bind(chromium);
chromium.launch=(opt={})=>launch({...opt,args:[...(opt.args||[]).filter(a=>!a.startsWith('--use-angle=')),'--use-angle=gl','--ignore-gpu-blocklist','--ozone-platform=x11']})
