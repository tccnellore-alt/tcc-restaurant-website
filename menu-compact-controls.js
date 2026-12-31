/* TCC compact mobile search and quick-actions controls.
   Existing menu filter and action handlers remain the source of truth. */
(function(){
  "use strict";
  const init=()=>{
    const searchToggle=document.getElementById("menuSearchToggle");
    const searchPanel=document.getElementById("menuSearchPanel");
    const searchInput=document.getElementById("menuSearch");
    const searchClose=document.getElementById("menuSearchClose");
    const quickBar=document.getElementById("mobileQuickActions");
    const quickToggle=document.getElementById("mobileBarToggle");
    if(!searchToggle||!searchPanel||!searchInput||!searchClose||!quickBar||!quickToggle)return;

    const mobile=window.matchMedia("(max-width:849px)");
    let searchOpen=false;
    let searchAutoCloseTimer=null;
    let quickAutoCloseTimer=null;
    const SEARCH_IDLE_MS=30000;
    const QUICK_IDLE_MS=6000;

    const stopSearchAutoClose=()=>{
      if(searchAutoCloseTimer!==null)window.clearTimeout(searchAutoCloseTimer);
      searchAutoCloseTimer=null;
    };
    const scheduleSearchAutoClose=()=>{
      stopSearchAutoClose();
      if(!searchOpen)return;
      searchAutoCloseTimer=window.setTimeout(()=>{
        if(document.activeElement===searchInput)return;
        clearSearch();
        setSearchOpen(false,false);
      },SEARCH_IDLE_MS);
    };

    const setSearchOpen=(open,focus)=>{
      searchOpen=!!open&&mobile.matches;
      if(!searchOpen)stopSearchAutoClose();
      searchToggle.hidden=searchOpen;
      searchPanel.hidden=!searchOpen;
      searchToggle.setAttribute("aria-expanded",String(searchOpen));
      searchToggle.setAttribute("aria-label",searchOpen?"Menu search open":"Open menu search");
      if(searchOpen&&focus){
        window.setTimeout(()=>{
          searchInput.focus({preventScroll:true});
          scheduleSearchAutoClose();
        },80);
      }else if(searchOpen){
        scheduleSearchAutoClose();
      }
    };

    const clearSearch=()=>{
      if(!searchInput.value)return;
      searchInput.value="";
      searchInput.dispatchEvent(new Event("input",{bubbles:true}));
    };

    searchToggle.addEventListener("click",()=>setSearchOpen(true,true));
    searchClose.addEventListener("click",()=>{
      clearSearch();
      setSearchOpen(false,false);
    });
    ["input","keydown","pointerdown","touchstart"].forEach(type=>{
      searchInput.addEventListener(type,()=>scheduleSearchAutoClose(),{passive:true});
    });
    searchInput.addEventListener("keydown",event=>{
      if(event.key==="Escape"){
        setSearchOpen(false,false);
        searchToggle.focus({preventScroll:true});
      }
    });

    // Category navigation collapses the search control and clears any stale query.
    document.addEventListener("click",event=>{
      if(event.target.closest(".menu-tab,.food-tab")&&searchOpen){
        clearSearch();
        setSearchOpen(false,false);
      }
    });

    // On desktop, preserve the original always-visible full search field.
    const syncSearchViewport=()=>{
      if(mobile.matches){
        setSearchOpen(false,false);
      }else{
        searchOpen=false;
        searchToggle.hidden=true;
        searchPanel.hidden=false;
        searchToggle.setAttribute("aria-expanded","false");
      }
    };
    syncSearchViewport();
    mobile.addEventListener?.("change",syncSearchViewport);

    const stopQuickAutoClose=()=>{
      if(quickAutoCloseTimer!==null)window.clearTimeout(quickAutoCloseTimer);
      quickAutoCloseTimer=null;
    };
    const scheduleQuickAutoClose=()=>{
      stopQuickAutoClose();
      if(!quickBar.classList.contains("is-expanded"))return;
      quickAutoCloseTimer=window.setTimeout(()=>setQuickBarOpen(false),QUICK_IDLE_MS);
    };

    const setQuickBarOpen=open=>{
      const expanded=!!open&&mobile.matches;
      if(!expanded)stopQuickAutoClose();
      quickBar.classList.toggle("is-expanded",expanded);
      document.body.classList.toggle("tcc-quick-actions-open",expanded);
      quickToggle.setAttribute("aria-expanded",String(expanded));
      quickToggle.setAttribute("aria-label",expanded?"Close quick actions":"Open quick actions");
      quickToggle.querySelector("span").textContent=expanded?"×":"☰";
      if(expanded)scheduleQuickAutoClose();
    };

    quickToggle.addEventListener("click",()=>{
      setQuickBarOpen(!quickBar.classList.contains("is-expanded"));
    });
    ["pointermove","pointerdown","touchstart","keydown"].forEach(type=>{
      quickBar.addEventListener(type,scheduleQuickAutoClose,{passive:true});
    });
    quickBar.addEventListener("click",event=>{
      if(event.target.closest(".mobile-bar-toggle"))return;
      if(event.target.closest("a,.tcc-mobile-history"))setQuickBarOpen(false);
    });
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&quickBar.classList.contains("is-expanded")){
        setQuickBarOpen(false);
        quickToggle.focus({preventScroll:true});
      }
    });
    document.addEventListener("pointerdown",event=>{
      if(quickBar.classList.contains("is-expanded")&&!quickBar.contains(event.target)){
        setQuickBarOpen(false);
      }
    });
    mobile.addEventListener?.("change",()=>setQuickBarOpen(false));
  };

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();