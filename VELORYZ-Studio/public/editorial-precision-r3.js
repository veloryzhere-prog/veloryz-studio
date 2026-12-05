/* Route guard: the reference homepage receives neither asset. If SPA navigation
   enters the classic home, remove the marker and leave its styles untouched. */
(()=>{'use strict';
 const root=document.documentElement;
 const sync=()=>{const path=location.pathname.replace(/\/index\.html$/,'').replace(/\.html$/,'').replace(/\/+$/,'')||'/';root.toggleAttribute('data-vz-editorial',path!=='/'&&!path.startsWith('/admin')&&!path.startsWith('/studio-original')&&!path.startsWith('/design-source-previews'));};
 sync();document.addEventListener('studio:route',sync);window.addEventListener('popstate',sync);
})();
