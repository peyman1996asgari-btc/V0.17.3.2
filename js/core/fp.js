/* FOXPIPO — application namespace + module registry
   file: js/core/fp.js
   Every file ends with FP.mod('<its own path>'). At startup boot.js compares the <script> tags in
   index.html with FP.modules and shows a red banner naming any file that is missing or incomplete. */
const FP={version:'0.0.0',build:'',config:{},modules:[],hooks:{},perf:{},mod(n){this.modules.push(n)}};
function mountView(html){document.getElementById('views').insertAdjacentHTML('beforeend',html)}

FP.mod('js/core/fp.js');
